import { useEffect, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { streamMessage } from "./api";
import "./App.css";

const publicLinks = [
  { label: "LinkedIn", url: "https://www.linkedin.com/in/chayan-sehgal/" },
  { label: "GitHub", url: "https://github.com/Chayansehgalll" },
  { label: "Portfolio", url: "https://chayans.vercel.app/" },
  {
    label: "Resume",
    url: "https://drive.google.com/file/d/1jZsu1WxD2f1r4YQrf1m0_FcfJ0b8JutM/view?usp=sharing",
  },
];

const publicLinksResponse = `Here are my links:\n\n${publicLinks
  .map(({ label, url }) => `- **${label}:** ${url}`)
  .join("\n")}`;
const resumeResponse = `Here's my resume: [View my resume](${publicLinks[3].url})`;
const resumeTerms = new Set(["resume", "cv", "curriculum", "vitae"]);
const resumeRequestVerbs = new Set([
  "access", "attach", "attached", "copy", "download", "forward", "get",
  "give", "have", "link", "need", "provide", "request", "see", "send",
  "share", "show", "view", "want",
]);
const resumeRequestWords = new Set([
  ...resumeTerms,
  ...resumeRequestVerbs,
  "a", "an", "can", "could", "do", "for", "here", "i", "me", "my",
  "of", "please", "the", "to", "you", "your",
]);
const resumeBareRequestWords = new Set([
  ...resumeTerms, "a", "an", "my", "please", "the", "your",
]);
const generalLinkTerms = new Set([
  "link", "links", "portfolio", "site", "sites", "url", "urls",
  "website", "websites",
]);
const generalLinkRequestWords = new Set([
  ...generalLinkTerms,
  "a", "all", "an", "are", "can", "could", "do", "for", "get", "give",
  "have", "here", "i", "is", "me", "my", "need", "of", "please",
  "provide", "show", "share", "send", "the", "to", "want", "what",
  "where", "you", "your",
]);

function getDirectResponse(question) {
  const words = question.toLowerCase().match(/[a-z]+/g) ?? [];
  const wordSet = new Set(words);

  if (
    [...wordSet].some((word) => resumeTerms.has(word)) &&
    words.every((word) => resumeRequestWords.has(word)) &&
    ([...wordSet].some((word) => resumeRequestVerbs.has(word)) ||
      words.every((word) => resumeBareRequestWords.has(word)))
  ) {
    return resumeResponse;
  }

  if (
    [...wordSet].some((word) => generalLinkTerms.has(word)) &&
    ![...wordSet].some((word) =>
      resumeTerms.has(word) || word === "github" || word === "linkedin"
    ) &&
    words.every((word) => generalLinkRequestWords.has(word))
  ) {
    return publicLinksResponse;
  }

  return null;
}

const exampleChats = [
  {
    id: "full-stack",
    title: "Full-stack opportunity",
    source: "Talent partner",
    preview: "Are you open to a new role?",
    messages: [
      {
        role: "contact",
        text: "Hi Chayan! I came across your profile and saw you’re working as a Junior Software Engineer at Innova Solutions. Are you open to hearing about a full-stack role?",
      },
      {
        role: "assistant",
        text: "Hey, thanks for reaching out! Yes, I’m open to the right opportunity. I’ve been working on production applications with React and TypeScript, and I’m interested in learning more.",
      },
      {
        role: "contact",
        text: "Nice. I noticed you helped migrate three apps from CRA to Vite. What kind of impact did that have?",
      },
      {
        role: "assistant",
        text: "Builds went from around 45 seconds to about 3 seconds. I also worked on page-load performance and reusable components across the apps.",
      },
      {
        role: "contact",
        text: "That’s a great result, and very relevant to what our team needs. Would you have time for a quick intro call this week?",
      },
      {
        role: "assistant",
        text: "Great to hear! I’d love to connect and learn more about the role. Send me a couple of times that work for you and I’ll do my best to make one of them.",
      },
    ],
  },
  {
    id: "genai",
    title: "GenAI engineer intro",
    source: "AI hiring team",
    preview: "Is your AI work professional or project-based?",
    messages: [
      {
        role: "contact",
        text: "Hey Chayan, we saw your AI assistant and multimodal RAG projects. Are you working with GenAI professionally, or are these personal projects?",
      },
      {
        role: "assistant",
        text: "They’re hands-on projects. My professional experience is in software engineering, and I’ve been building my GenAI skills through projects using Python, FastAPI, LLM APIs, and RAG.",
      },
      {
        role: "contact",
        text: "That makes sense. Could you tell me a little more about the RAG project?",
      },
      {
        role: "assistant",
        text: "It works with documents that can include text, tables, and images. I built the processing and retrieval flow with embeddings and a vector database, and used OCR for image content.",
      },
      {
        role: "contact",
        text: "That’s a thoughtful project, especially the multimodal part. We’re building AI features and your software background could be a strong fit. Would you be interested in a conversation?",
      },
      {
        role: "assistant",
        text: "Absolutely, I’d love to hear more about the team and what you’re building. Happy to set up a time that works.",
      },
    ],
  },
  {
    id: "intro-call",
    title: "Let’s connect",
    source: "Recruiter",
    preview: "Would you be open to chatting?",
    messages: [
      {
        role: "contact",
        text: "Hi Chayan! I’m hiring for a software engineer role and your experience improving production apps caught my eye. What kind of opportunity are you looking for next?",
      },
      {
        role: "assistant",
        text: "Hi, thanks for reaching out. I’m interested in software engineering roles, especially full-stack work or roles where I can bring in my AI/GenAI project experience too.",
      },
      {
        role: "contact",
        text: "Good to know. The team uses React and TypeScript, and there’s room to work on some AI product features as well. Does that sound interesting?",
      },
      {
        role: "assistant",
        text: "It does! React and TypeScript are a big part of my current work, and I’d be excited to contribute to AI features too. I’d love to hear more about the position.",
      },
      {
        role: "contact",
        text: "Wonderful. Could we arrange a short call to walk you through the role?",
      },
      {
        role: "assistant",
        text: "That sounds great. I’d be happy to connect—send me the details and a time that suits you!",
      },
    ],
  },
];

function FormattedText({ text }) {
  if (!text) return null;

  return (
    <div className="formatted-text">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          a: ({ href, children }) => href
            ? <a href={href} target="_blank" rel="noopener noreferrer">{children}</a>
            : <span>{children}</span>,
        }}
      >
        {text}
      </ReactMarkdown>
    </div>
  );
}

export default function App() {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [selectedSample, setSelectedSample] = useState(null);
  const [historyOpen, setHistoryOpen] = useState(false);
  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    if (messages.length > 0 && !selectedSample) {
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, loading, selectedSample]);

  async function handleSend(questionOverride) {
    const question = (questionOverride ?? input).trim();
    if (!question || loading) return;
    const directResponse = getDirectResponse(question);

    setSelectedSample(null);
    setInput("");
    setLoading(true);
    setMessages((previous) => [
      ...previous,
      { role: "user", text: question },
      { role: "assistant", text: "" },
    ]);

    try {
      if (directResponse) {
        setMessages((previous) => {
          const updated = [...previous];
          const last = updated[updated.length - 1];
          if (last?.role === "assistant") {
            updated[updated.length - 1] = { ...last, text: directResponse };
          }
          return updated;
        });
      } else {
        await streamMessage(question, (chunk) => {
          setMessages((previous) => {
            const updated = [...previous];
            const last = updated[updated.length - 1];
            if (last?.role === "assistant") {
              updated[updated.length - 1] = { ...last, text: last.text + chunk };
            }
            return updated;
          });
        });
      }
    } catch {
      setMessages((previous) => {
        const updated = [...previous];
        const last = updated[updated.length - 1];
        if (last?.role === "assistant") {
          updated[updated.length - 1] = {
            ...last,
            text: "I could not generate a response right now. Please try again.",
          };
        }
        return updated;
      });
    } finally {
      setLoading(false);
    }
  }

  function handleKeyDown(event) {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      handleSend();
    }
  }

  function resetConversation() {
    setSelectedSample(null);
    setHistoryOpen(false);
    setMessages([]);
    setInput("");
    inputRef.current?.focus();
  }

  return (
    <main className="interface">
      <aside className="history-panel">
        <header className="brand">
          <div className="brand-mark">CS</div>
          <div>
            <strong>CHAYAN / AI</strong>
            <span>PORTFOLIO ASSISTANT</span>
          </div>
        </header>

        <button
          className="mobile-history-toggle"
          type="button"
          onClick={() => setHistoryOpen((open) => !open)}
          aria-label={historyOpen ? "Hide conversations" : "Show conversations"}
          aria-expanded={historyOpen}
          aria-controls="history-list"
        >
          <span /><span /><span />
        </button>

        <button className="new-chat" type="button" onClick={resetConversation}>
          <span>+</span> NEW CHAT
        </button>

        <div className="history-heading">
          <span>CONVERSATIONS</span>
          <span>{String(exampleChats.length + (messages.length > 0 ? 1 : 0)).padStart(2, "0")}</span>
        </div>

        <nav id="history-list" className={`history-list ${historyOpen ? "is-open" : ""}`} aria-label="Conversations">
          {messages.length > 0 && (
            <button
              className={`history-item ${!selectedSample ? "active" : ""}`}
              type="button"
              onClick={() => {
                setSelectedSample(null);
                setHistoryOpen(false);
              }}
            >
              <span className="history-icon current-icon">↗</span>
              <span className="history-copy">
                <strong>Current conversation</strong>
                <span>{messages.slice().reverse().find((message) => message.role === "user")?.text ?? "Your live chat"}</span>
              </span>
              <span className="history-tag current-tag">LIVE</span>
            </button>
          )}
          {exampleChats.map((chat) => (
            <button
              className={`history-item ${selectedSample?.id === chat.id ? "active" : ""}`}
              type="button"
              key={chat.id}
              onClick={() => {
                setSelectedSample(chat);
                setHistoryOpen(false);
              }}
            >
              <span className="history-icon">{chat.source.slice(0, 1)}</span>
              <span className="history-copy">
                <strong>{chat.title}</strong>
                <span>{chat.preview}</span>
              </span>
              <span
                className="history-star"
                title="Illustrative conversation"
                aria-label="Illustrative conversation"
              >✦</span>
            </button>
          ))}
        </nav>

        <footer className="sidebar-footer">
          <span className="availability"><i /> OPEN TO OPPORTUNITIES</span>
          {selectedSample && <p>Illustrative conversations, not actual correspondence.</p>}
        </footer>
      </aside>

      <section className="conversation-panel">
        <header className="conversation-header">
          <div>
            <span className="live-mark">●</span>
            <span>{selectedSample ? "CONVERSATION" : "LIVE REPRESENTATIVE"}</span>
          </div>
          {selectedSample ? (
            <span className="conversation-star" title="Illustrative conversation" aria-label="Illustrative conversation">✦</span>
          ) : (
            <span className="session-code">SESSION / {String(messages.length).padStart(2, "0")}</span>
          )}
        </header>

        <div className="chat-stream" aria-live="polite">
          {!selectedSample && messages.length === 0 && (
            <div className="welcome">
              <p className="eyebrow">START A QUERY</p>
              <h2>What do you want to<br />know first?</h2>
              <div className="prompt-grid">
                {[
                  "Summarize your experience",
                  "What AI projects have you built?",
                  "Which technologies do you use?",
                  "Why should we hire you?",
                ].map((prompt, index) => (
                  <button type="button" key={prompt} onClick={() => handleSend(prompt)}>
                    <span>0{index + 1}</span>
                    {prompt}
                  </button>
                ))}
              </div>
            </div>
          )}

          {(selectedSample?.messages ?? messages).map((message, index) => {
            if (message.role === "assistant" && !message.text) return null;
            return (
              <article key={index} className={`message ${message.role}`}>
                <div className="message-label">
                  {message.role === "contact"
                    ? selectedSample?.source.toUpperCase()
                    : message.role === "user" ? "YOU" : "CHAYAN / AI"}
                </div>
                <div className="message-content">
                  {message.role !== "user"
                    ? <FormattedText text={message.text} />
                    : message.text}
                </div>
              </article>
            );
          })}

          {selectedSample && (
            <div className="conversation-disclaimer">
              ✦ Illustrative conversations, not actual correspondence.
            </div>
          )}

          {!selectedSample && loading && messages[messages.length - 1]?.text === "" && (
            <article className="message assistant">
              <div className="message-label">CHAYAN / AI</div>
              <div className="typing"><span /><span /><span /></div>
            </article>
          )}
          <div ref={messagesEndRef} />
        </div>

        <div className="composer">
          <div className="composer-label">
            <span>MESSAGE</span>
            <span>{input.length}/500</span>
          </div>
          <div className="composer-control">
            <textarea
              ref={inputRef}
              value={input}
              onChange={(event) => setInput(event.target.value.slice(0, 500))}
              onKeyDown={handleKeyDown}
              placeholder="Ask a specific question..."
              rows={1}
            />
            <button
              className="send-button"
              type="button"
              onClick={() => handleSend()}
              disabled={loading || !input.trim()}
              aria-label="Send message"
            >
              <span>{loading ? "WAIT" : "SEND"}</span>
              <b>↗</b>
            </button>
          </div>
        </div>
      </section>
    </main>
  );
}
