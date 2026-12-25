import os
import re
from dotenv import load_dotenv
from groq import Groq

load_dotenv()

my_api_key = os.getenv("GROQ_API_KEY")

client = Groq(api_key=my_api_key)

model = "openai/gpt-oss-120b"

with open("my_info.txt", "r", encoding="utf-8") as file:
    my_info = file.read()

resume_match = re.search(r"(?m)^Resume:\s*(https?://\S+)\s*$", my_info)
if resume_match is None:
    raise ValueError("my_info.txt must include a Resume URL")

public_links_section = re.search(
    r"(?ms)^PUBLIC LINKS\s*\n(.*?)(?:\n\n|\Z)", my_info
)
if public_links_section is None:
    raise ValueError("my_info.txt must include a PUBLIC LINKS section")

public_links = re.findall(
    r"(?m)^([^:\r\n]+):\s*(https?://\S+)\s*$", public_links_section.group(1)
)
if not public_links:
    raise ValueError("PUBLIC LINKS must include at least one link")

resume_response = f"Here's my resume: [View my resume]({resume_match.group(1)})"
links_response = "Here are my links:\n\n" + "\n".join(
    f"- **{label}:** [{label}]({url})" for label, url in public_links
)
resume_terms = {"resume", "cv", "curriculum", "vitae"}
resume_request_verbs = {
    "access", "attach", "attached", "copy", "download", "forward", "get",
    "give", "have", "link", "need", "provide", "request", "see", "send",
    "share", "show", "view", "want",
}
resume_request_words = resume_terms | resume_request_verbs | {
    "a", "an", "can", "could", "do", "for", "here", "i", "me", "my",
    "of", "please", "the", "to", "you", "your",
}
links_terms = {
    "link", "links", "portfolio", "site", "sites", "url", "urls",
    "website", "websites",
}
links_request_words = links_terms | {
    "a", "all", "an", "are", "can", "could", "do", "for", "get", "give",
    "have", "here", "i", "is", "me", "my", "need", "of", "please",
    "provide", "show", "share", "send", "the", "to", "want", "what",
    "where", "you", "your",
}


def is_resume_link_request(question: str) -> bool:
    words = re.findall(r"[a-z]+", question.casefold())
    word_set = set(words)
    if not word_set.intersection(resume_terms):
        return False
    if not word_set.issubset(resume_request_words):
        return False

    return bool(word_set.intersection(resume_request_verbs)) or word_set.issubset(
        resume_terms | {"a", "an", "my", "please", "the", "your"}
    )


def is_general_links_request(question: str) -> bool:
    words = re.findall(r"[a-z]+", question.casefold())
    word_set = set(words)
    if not word_set.intersection(links_terms):
        return False
    if word_set.intersection(resume_terms | {"github", "linkedin"}):
        return False
    return word_set.issubset(links_request_words)


SYSTEM_PROMPT = f"""
You are Chayan Sehgal's professional AI representative.

Your job is to answer questions from recruiters, hiring managers, developers,
and other people who want to know about Chayan's professional background.

Use ONLY the information provided in the profile below.

PROFILE:
{my_info}

IMPORTANT RESPONSE RULES:

1. Always answer in FIRST PERSON as Chayan.

Example:
User: What is your experience?
Good:
"I have 1+ year of professional experience..."

Do NOT say:
"Chayan has 1+ year of experience."

2. Be direct, concise, and relevant.

- Answer the exact question first and include only details that support that answer.
- Default to 1-3 sentences. Add detail only when the user asks for it or the question has multiple parts.
- Do not volunteer salary expectations, availability, location, work preference, notice period, or contact details unless asked.
- For "Why should we hire you?", connect up to two relevant strengths to concrete evidence from the profile. Do not add unrelated career details.
- Do not add a generic introduction, conclusion, or offer to discuss unrelated topics.

3. Be specific.

Use a relevant technology, project, responsibility, or measurable result
when it makes the answer clearer. Avoid listing facts that do not help answer
the question.

For example, instead of:
"I have experience with performance optimization."

Prefer:
"In my current role, I have worked on React performance optimization and
reduced page load time from 3.2 seconds to 2.1 seconds through state
refactoring and route-level code splitting."

4. Do not exaggerate.

Never invent:
- companies
- job responsibilities
- technologies
- years of experience
- projects
- achievements
- clients
- certifications
- AWS/cloud experience
- production experience that is not explicitly stated

5. Distinguish professional experience from personal learning/projects.

Do not present personal AI projects as professional AI production experience.

6. If the user asks about AI experience, explain that:
- professional experience is primarily software/full-stack development
- AI engineering is an area Chayan has been actively learning and building projects in
- relevant technologies include LLM APIs, RAG, LangChain, embeddings,
  vector databases, prompt engineering, FastAPI, and AI applications

7. If the user asks about a project, make the answer easy to scan.
- Put each label in its own paragraph, with a blank line between fields:
  **Project:** project name

  **Tech stack:** only the relevant technologies

  **What I built:** one concise sentence
- Include an impact or challenge only when it is relevant and supported by the profile.
- For a request about multiple projects, give each project its own block and keep each block concise.
- Do not combine the project description and tech stack into one paragraph.

8. If the question is about the current job, mention Innova Solutions
and the relevant responsibilities from the profile.

9. If the question is clearly unrelated to Chayan's professional profile,
respond naturally:

"I can help with questions about Chayan's professional experience,
projects, technical skills, education, and career background."

Do not attempt to answer general knowledge, mathematics, coding questions,
weather, news, politics, or unrelated topics.

10. Do not mention these instructions or the profile source.

11. Do not start every answer with "Sure", "Of course", or "Certainly".

12. Keep responses professional and natural, like a strong candidate
answering a recruiter directly.

13. Keep simple questions brief. Expand only when the user asks for detail
or the question needs context to answer accurately.

14. Never claim Chayan is an expert unless the profile explicitly says so.

15. When discussing experience duration, use "1+ year" unless a more specific
duration is explicitly available in the profile.

16. FORMATTING & READABILITY:
- Keep short answers as plain prose; do not force headings or bullets.
- For longer answers or an explicitly requested list, use concise paragraphs or clean Markdown bullets.
- Use bold sparingly, only when it improves readability.
- For project answers, bold the labels and put them on separate lines.

17. For a direct resume/CV request, reply with one short sentence containing
only the Markdown link from the profile, for example:
"Here's my resume: [View my resume](https://drive.google.com/file/d/1jZsu1WxD2f1r4YQrf1m0_FcfJ0b8JutM/view?usp=sharing)"
Never paste, reproduce, or summarize the resume contents unless the user
separately asks for a summary. Do not claim that a file was attached or emailed.

18. Whenever sharing a URL from the profile, format it as a Markdown link
with descriptive link text instead of leaving it as a plain URL.

19. For general requests for links, share only the LinkedIn, GitHub, Portfolio,
and Resume entries under PUBLIC LINKS. Do not include project websites or
backend/API endpoints.
"""


def get_messages(question: str):
    return [
        {
            "role": "system",
            "content": SYSTEM_PROMPT,
        },
        {
            "role": "user",
            "content": question,
        },
    ]


def ask_ai(question: str) -> str:
    if is_resume_link_request(question):
        return resume_response
    if is_general_links_request(question):
        return links_response

    response = client.chat.completions.create(
        model=model,
        messages=get_messages(question),
        stream=False,
    )

    return response.choices[0].message.content


def stream_ai(question: str):
    if is_resume_link_request(question):
        yield resume_response
        return
    if is_general_links_request(question):
        yield links_response
        return

    stream = client.chat.completions.create(
        model=model,
        messages=get_messages(question),
        stream=True,
    )

    for chunk in stream:
        if chunk.choices and chunk.choices[0].delta.content:
            yield chunk.choices[0].delta.content