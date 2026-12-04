import ChatBox from "@/components/ChatBox";
export default function Assistant() {
  return <div className="max-w-3xl h-[calc(100vh-3rem)] flex flex-col"><h1 className="font-display text-3xl font-bold mb-3">AI Assistant</h1>
    <div className="glass p-3 flex-1 min-h-0"><ChatBox endpoint="/api/assistant" placeholder="Ask me how to build an agent, improve instructions, or fix an error." /></div></div>;
}
