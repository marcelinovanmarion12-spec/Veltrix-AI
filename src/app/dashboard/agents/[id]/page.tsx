import AgentBuilder from "@/components/AgentBuilder";
export default function EditAgent({ params }: { params: { id: string } }) { return <AgentBuilder agentId={params.id} />; }
