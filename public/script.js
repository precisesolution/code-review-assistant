// Grab references to the HTML elements we need to read from or update
const codeInput = document.getElementById("codeInput");
const languageSelect = document.getElementById("language");
const reviewBtn = document.getElementById("reviewBtn");
const errorMsg = document.getElementById("errorMsg");
const reviewOutput = document.getElementById("reviewOutput");

// Run this function whenever the button is clicked
reviewBtn.addEventListener("click", async () => {
  const code = codeInput.value;
  const language = languageSelect.value;

  // Clear any previous error
  errorMsg.textContent = "";

  // Don't even try if the box is empty
  if (!code.trim()) {
    errorMsg.textContent = "Paste some code first.";
    return;
  }

  // Disable the button and show a loading state so the user knows something is happening
  reviewBtn.disabled = true;
  reviewBtn.textContent = "Reviewing...";
  reviewOutput.innerHTML = `<p class="placeholder">Analyzing your code...</p>`;

  try {
    // Send the code to our own backend (server.js), not directly to OpenAI
    const response = await fetch("/api/review", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code, language }),
    });

    const data = await response.json();

    if (!response.ok) {
      // The server responded with an error status (e.g. 400 or 500)
      throw new Error(data.error || "Something went wrong.");
    }

    // Convert the AI's Markdown response into HTML and display it
    reviewOutput.innerHTML = markdownToHtml(data.review);
  } catch (err) {
    errorMsg.textContent = err.message;
    reviewOutput.innerHTML = `<p class="placeholder">Your review will appear here.</p>`;
  } finally {
    // Always re-enable the button, whether it succeeded or failed
    reviewBtn.disabled = false;
    reviewBtn.textContent = "Review Code";
  }
});

// A small, purpose-built Markdown-to-HTML converter.
// We only need to handle the subset of Markdown our AI prompt actually produces:
// headings (##), bullet lists (-), and fenced code blocks (```).
function markdownToHtml(markdown) {
  const escapeHtml = (str) =>
    str.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

  // Pull out fenced code blocks first so their contents aren't touched by other rules
  const codeBlocks = [];
  let text = markdown.replace(/```[\w]*\n([\s\S]*?)```/g, (match, code) => {
    codeBlocks.push(escapeHtml(code.trim()));
    return `@@CODEBLOCK${codeBlocks.length - 1}@@`;
  });

  text = escapeHtml(text);

  // Headings: "## Summary" -> <h2>Summary</h2>
  text = text.replace(/^## (.*$)/gm, "<h2>$1</h2>");

  // Bullet lists: group consecutive "- item" lines into a single <ul>
  text = text.replace(/(^- .*(\n|$))+/gm, (match) => {
    const items = match
      .trim()
      .split("\n")
      .map((line) => `<li>${line.replace(/^- /, "")}</li>`)
      .join("");
    return `<ul>${items}</ul>`;
  });

  // Remaining plain lines become paragraphs
  text = text
    .split("\n")
    .map((line) => {
      if (line.startsWith("<h2>") || line.startsWith("<ul>") || line.trim() === "") {
        return line;
      }
      return `<p>${line}</p>`;
    })
    .join("\n");

  // Swap the code block placeholders back in as real <pre><code> blocks
  text = text.replace(/@@CODEBLOCK(\d+)@@/g, (match, i) => {
    return `<pre><code>${codeBlocks[i]}</code></pre>`;
  });

  return text;
}
