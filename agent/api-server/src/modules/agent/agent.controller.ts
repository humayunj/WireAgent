import {
  Controller,
  MessageEvent,
  Query,
  Sse,
  UseGuards,
} from "@nestjs/common";
import { Observable, ReplaySubject, Subject } from "rxjs";
import { PrivyAuthGuard } from "src/guards/privy-auth.guard";
import { AgentService } from "./agent.service";

@Controller("agent")
@UseGuards(PrivyAuthGuard)
export class AgentController {
  constructor(private readonly agentService: AgentService) {}

  @Sse("run")
  runAgent(@Query("prompt") prompt: string): Observable<MessageEvent> {
    const subject = new ReplaySubject<MessageEvent>();

    const emit = (data: object) =>
      subject.next({ data: JSON.stringify(data) } as MessageEvent);

    // run async to return the observable so nest can stream the response
    (async () => {
      try {
        emit({ type: "start" });

        // check for commentary intent
        const commentaryMatch = prompt.match(
          /(?:commentary|live|ball.by.ball).*?([\w-]+vs[\w-]+|[\w-]+-vs-[\w-]+)/i,
        );
        if (commentaryMatch) {
          // return early if commentary intent is found
          console.log("commentary-start", commentaryMatch[1]);
          emit({
            type: "commentary-start",
            matchId: commentaryMatch[1],
          });
          subject.next({ data: "[DONE]" });
          subject.complete();
          return; // return
        }

        const stream = await this.agentService.getAgent().stream({
          prompt,
          onStepFinish: (step) => {
            if (step.toolCalls?.length) {
              emit({ type: "tool-calls", toolCalls: step.toolCalls });
            }
            if (step.toolResults?.length) {
              emit({ type: "tool-results", toolResults: step.toolResults });
            }
          },
        });

        for await (const chunk of stream.textStream) {
          emit({ type: "token", token: chunk });
        }

        subject.next({ data: "[DONE]" } as MessageEvent);
        subject.complete();
      } catch (error) {
        console.error("Error", error);
        subject.error(error);
      }
    })().catch((error) => {
      console.error("Error", error);
      subject.error(error);
    });

    return subject.asObservable();
  }
}
