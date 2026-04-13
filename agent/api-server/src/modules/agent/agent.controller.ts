import { Controller, MessageEvent, Query, Sse } from "@nestjs/common";
import { Observable, Subject } from "rxjs";
import { AgentService } from "./agent.service";

@Controller("agent")
export class AgentController {
  constructor(private readonly agentService: AgentService) {}

  @Sse("run")
  runAgent(@Query("prompt") prompt: string): Observable<MessageEvent> {
    const subject = new Subject<MessageEvent>();

    const emit = (data: object) =>
      subject.next({ data: JSON.stringify(data) } as MessageEvent);

    // run async to return the observable so nest can stream the response
    (async () => {
      try {
        emit({ type: "start" });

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
