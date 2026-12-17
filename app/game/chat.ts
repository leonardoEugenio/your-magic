import type { ChatChannel } from "@/app/types/chat";
import type { Team } from "@/app/types/room";

type Member = { id: string; team: Team };

// be60: quem recebe a mensagem, contando quem escreveu. "equipe" nunca sai do time.
export function chatRecipients(members: Iterable<Member>, sender: Member, channel: ChatChannel): string[] {
  return [...members].filter((member) => channel === "todos" || member.team === sender.team).map((member) => member.id);
}
