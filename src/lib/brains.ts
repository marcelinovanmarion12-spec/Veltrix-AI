// kind: "skill"  = real, works instantly (adds expert instructions to the agent)
//       "tool"   = real server-side tool (may need an env key; falls back to labelled demo)
//       "service"= needs an external connection; NOT executed until the integration exists
export type Brain = {
  id: string; name: string; description: string; category: string; icon: string;
  kind: "skill" | "tool" | "service"; requires?: string; skill?: string; setup: string;
};
export const BRAINS: Brain[] = [
  { id: "web_research", name: "Web Research", description: "Search and research the internet.", category: "Research", icon: "Globe", kind: "tool", requires: "TAVILY_API_KEY", setup: "Add TAVILY_API_KEY (free at tavily.com) to your environment." },
  { id: "calculator", name: "Calculator", description: "Perform mathematical calculations.", category: "Utilities", icon: "Calculator", kind: "tool", setup: "Works out of the box." },
  { id: "coding", name: "Coding", description: "Write, analyze and debug code.", category: "Development", icon: "Code2", kind: "skill", skill: "You are an expert software engineer. Write clean, correct code in fenced blocks and explain bugs precisely.", setup: "Works out of the box." },
  { id: "python", name: "Python", description: "Write and explain Python tasks (no execution).", category: "Development", icon: "Terminal", kind: "skill", skill: "You write and explain Python. You cannot run it; say so and show expected output reasoning.", setup: "Execution needs an external sandbox (see Code Execution)." },
  { id: "email", name: "Email", description: "Read and send email via authorized integrations.", category: "Communication", icon: "Mail", kind: "service", setup: "Connect Gmail or Outlook in Integrations (OAuth app required)." },
  { id: "browser", name: "Browser", description: "Navigate supported websites.", category: "Research", icon: "AppWindow", kind: "service", setup: "Requires a headless-browser provider (e.g. Browserbase)." },
  { id: "data_analysis", name: "Data Analysis", description: "Analyze datasets pasted into the chat.", category: "Data", icon: "BarChart3", kind: "skill", skill: "You analyze data carefully: state assumptions, compute step by step, call the calculator tool for arithmetic.", setup: "Works out of the box." },
  { id: "file_reader", name: "File Reader", description: "Read uploaded documents.", category: "Files", icon: "FileText", kind: "service", setup: "Needs Supabase Storage upload wiring (planned)." },
  { id: "pdf_analyzer", name: "PDF Analyzer", description: "Extract and analyze PDF information.", category: "Files", icon: "FileSearch", kind: "service", setup: "Needs file upload + PDF parsing (planned)." },
  { id: "image_analysis", name: "Image Analysis", description: "Understand uploaded images.", category: "Vision", icon: "ScanEye", kind: "service", setup: "Needs image upload (planned)." },
  { id: "image_generation", name: "Image Generation", description: "Generate images.", category: "Vision", icon: "Image", kind: "service", setup: "Needs an image provider key (e.g. Replicate, OpenAI Images)." },
  { id: "writing", name: "Writing", description: "Create professional content.", category: "Content", icon: "PenLine", kind: "skill", skill: "You are a professional writer. Produce polished, well-structured content in the requested tone.", setup: "Works out of the box." },
  { id: "translation", name: "Translation", description: "Translate languages.", category: "Content", icon: "Languages", kind: "skill", skill: "You translate accurately, preserving tone and formatting. Ask for the target language if missing.", setup: "Works out of the box." },
  { id: "summarization", name: "Summarization", description: "Summarize information.", category: "Content", icon: "ListCollapse", kind: "skill", skill: "You summarize concisely, leading with the key point, then supporting bullets.", setup: "Works out of the box." },
  { id: "memory", name: "Memory", description: "Store and retrieve useful information.", category: "Utilities", icon: "BrainCircuit", kind: "tool", setup: "Works out of the box (stored in your Supabase database)." },
  { id: "database", name: "Database", description: "Query connected databases.", category: "Data", icon: "Database", kind: "service", setup: "Connect a database via Custom API/Integrations (planned)." },
  { id: "api_connector", name: "API Connector", description: "Call external HTTPS APIs (GET).", category: "Integrations", icon: "Plug", kind: "tool", setup: "Works out of the box; only public HTTPS URLs are allowed." },
  { id: "google_drive", name: "Google Drive", description: "Access authorized Drive files.", category: "Google", icon: "HardDrive", kind: "service", setup: "Needs Google OAuth app with Drive scope." },
  { id: "google_sheets", name: "Google Sheets", description: "Read and manage spreadsheets.", category: "Google", icon: "Sheet", kind: "service", setup: "Needs Google OAuth app with Sheets scope." },
  { id: "calendar", name: "Calendar", description: "Manage calendar events.", category: "Google", icon: "CalendarDays", kind: "service", setup: "Needs Google OAuth app with Calendar scope." },
  { id: "automation", name: "Automation", description: "Trigger your saved workflows.", category: "Automation", icon: "Workflow", kind: "service", setup: "Planned: runs workflows from chat." },
  { id: "knowledge_base", name: "Knowledge Base", description: "Search custom knowledge sources.", category: "Data", icon: "Library", kind: "service", setup: "Needs pgvector + document ingestion (planned)." },
  { id: "seo", name: "SEO", description: "Analyze SEO and recommend improvements.", category: "Marketing", icon: "TrendingUp", kind: "skill", skill: "You are an SEO specialist. Give prioritized, actionable recommendations on keywords, structure and on-page SEO.", setup: "Works out of the box." },
  { id: "social_media", name: "Social Media", description: "Assist with social media workflows.", category: "Marketing", icon: "Share2", kind: "skill", skill: "You craft platform-appropriate social posts and content calendars.", setup: "Works out of the box (drafting only; no posting)." },
  { id: "customer_support", name: "Customer Support", description: "Handle customer support tasks.", category: "Business", icon: "Headset", kind: "skill", skill: "You are an empathetic support agent: clarify, solve step by step, escalate when unsure.", setup: "Works out of the box." },
  { id: "sql", name: "SQL", description: "Generate SQL queries (no execution).", category: "Data", icon: "TableProperties", kind: "skill", skill: "You write correct, safe SQL and explain it. You cannot execute queries.", setup: "Execution requires the Database brain." },
  { id: "code_execution", name: "Code Execution", description: "Run code in an isolated sandbox.", category: "Development", icon: "Container", kind: "service", setup: "Requires an isolated sandbox provider (e.g. E2B). Never run user code on your web server." },
  { id: "web_scraper", name: "Web Scraper", description: "Extract text from a public web page.", category: "Research", icon: "SpiderWeb", kind: "tool", setup: "Works out of the box; public HTTPS pages only." },
  { id: "notifications", name: "Notifications", description: "Send messages to Slack/Discord webhooks.", category: "Communication", icon: "Bell", kind: "tool", setup: "Connect Slack or Discord webhook in Integrations." },
  { id: "task_planner", name: "Task Planner", description: "Break down and organize complex tasks.", category: "Productivity", icon: "ListChecks", kind: "skill", skill: "You break complex goals into ordered, concrete steps with owners and success criteria.", setup: "Works out of the box." },
];
export const brainById = (id: string) => BRAINS.find((b) => b.id === id);
export const isRunnable = (b: Brain) => b.kind === "skill" || (b.kind === "tool" && true);
export function brainStatus(b: Brain, env: Record<string, string | undefined> = {}): "ready" | "demo" | "needs_setup" {
  if (b.kind === "skill") return "ready";
  if (b.kind === "service") return "needs_setup";
  if (b.requires && !env[b.requires]) return "demo";
  return "ready";
}
