---
name: add-workflow
description: Run an Xpilot Agentic AI workflow bound to an Xpilot Prism app from a NestJS app (chat with an agent, a button that starts a long task, a run started by an app event) with @feelanet/xpilot-prism-workflow. Use when asked to add an AI agent, a chatbot, or to call, run or connect a workflow.
---

# Workflow 실행 (Xpilot Agentic AI)

에이전트와 여러 단계의 AI 작업은 Agentic AI 의 Workflow 로 만들고, 앱은 연결된 Workflow 를 실행만 합니다. 이 skill 은 `@feelanet/xpilot-prism-workflow` 를 Nest 앱에 연결합니다.

## 규칙

- **연결된 Workflow 가 하는 일을 앱 안에 다시 만들지 않습니다.** 그 일을 위해 모델을 직접 부르는 코드나 모델 SDK · API 키를 더하지 않습니다.
- **코드에는 연결한 Workflow 의 id 만 적습니다.** `xprism resources` 에서 `TYPE` 이 workflow 인 줄의 `RESOURCE ID` 입니다. `CONNECTION ID` 가 아닙니다. 환경마다 실행할 Workflow 는 Prism 이 정하므로, 실제로 실행되는 Workflow 는 이 id 의 것과 다를 수 있습니다.
- **화면은 Prism 을 직접 부르지 않습니다.** 백엔드가 실행하고 화면에 전합니다.
- **대화의 주인은 앱이 확인합니다.** 실행은 사용자가 아니라 앱의 이름으로 되고, Prism 은 앱의 사용자를 모릅니다. 사용자별 대화라면 대화 id 를 사용자 `id` 와 함께 앱의 DB 에 두고, 화면이 보낸 대화 id 가 그 사용자의 것인지 본 뒤에 씁니다.
- **주기 실행을 앱에 만들지 않습니다.** Agentic AI 의 스케줄을 씁니다.

## 먼저 확인할 것

1. **Nest 앱이 있어야 합니다.** 없으면 [create-nest-app](../create-nest-app/SKILL.md) 으로 먼저 만듭니다. Python 앱용 라이브러리는 아직 없습니다.
2. **Workflow 가 이 앱에 연결돼 있어야 합니다.** `xprism resources` 에 workflow 줄이 없으면 사용자에게 알립니다. Agentic AI 에서 Workflow 를 Prism 에 게시하고, Prism 에서 앱에 연결해 환경마다 매핑하는 일은 사용자가 화면에서 합니다. 코드로 할 수 없습니다.

## 절차

`xpilot-prism-nest-js/` 에서 합니다.

1. **라이브러리를 설치합니다.**

   ```bash
   pnpm add @feelanet/xpilot-prism-workflow
   ```

2. **앱의 루트 모듈에 한 번 등록합니다.** 키가 Workflow 이름입니다.

   ```ts
   import { Module } from "@nestjs/common";
   import { PrismWorkflowModule } from "@feelanet/xpilot-prism-workflow";

   @Module({
     imports: [
       PrismWorkflowModule.forRoot({
         workflows: { assistant: { workflowId: "<RESOURCE ID>" } },
       }),
     ],
   })
   export class AppModule {}
   ```

3. **서비스에서 이름으로 주입받아 씁니다.** 쓰임에 맞는 것을 고릅니다.

   ```ts
   constructor(
     @InjectPrismWorkflow("assistant") private readonly assistant: PrismWorkflow,
   ) {}
   ```

   | 쓰임 | 부르는 것 |
   | --- | --- |
   | 채팅 | `run(글, { conversationId })` 로 이벤트를 받아 화면에 흘려 보냅니다. 지난 대화는 `findMessages(대화 id)` |
   | 버튼으로 오래 걸리는 일 | `runInBackground(글, { files })` 가 돌려준 `id` 로 `findConversation(id)` 을 불러 상태를 봅니다 |
   | 앱 이벤트(파일 업로드 · 행 생성) | `runInBackground(글)` |
   | 결과 파일 | `findOutputs(대화 id)` · `downloadOutput(대화 id, path)` |
   | 멈추기 | `stop(대화 id)` |
   | 모델 고르기 | `findModels()` 가 `{ usableModels, model }` 을 돌려줍니다. `usableModels` 를 그 순서대로 보여 주고 `model`(기본 모델)을 처음에 선택해 둡니다. 고른 이름을 `run(글, { model })` 로 줍니다 |

   모델 이름을 코드에 적지 않습니다. 환경마다 Workflow 가 달라 모델도 다를 수 있습니다. 모델은 그 실행에만 적용되므로, 채팅에서 고른 모델을 이어 가려면 이어서 실행할 때마다 다시 줍니다. 사용자가 고를 필요가 없으면 `model` 을 생략합니다.

   첨부는 Node.js 의 `File` 로 줍니다: `new File([buffer], "report.xlsx")`.

4. **검사합니다.** `pnpm lint && pnpm typecheck && pnpm test`

## 채팅 — 이벤트를 화면에 흘려 보내기

```ts
@Post("messages")
async create(@Body() body: CreateChatMessageBodyDto, @Res() response: Response) {
  const events = await this.chatsService.run(body); // 거절되면 여기서 던진다. 응답을 시작하기 전이다
  response.setHeader("content-type", "text/event-stream");
  response.setHeader("cache-control", "no-cache");
  response.setHeader("x-accel-buffering", "no");
  for await (const event of events) {
    if (response.destroyed) {
      break; // 화면이 떠났다. 실행은 계속된다
    }
    response.write(`data: ${JSON.stringify(event)}\n\n`);
  }
  response.end();
}
```

- 첫 이벤트(`conversation.created` · `conversation.continued`)에 대화 id 가 있습니다. 다음 글을 보낼 때 `conversationId` 로 줍니다.
- 답이 써지는 대로 보이게 하려면 `node.stream` 이벤트에서 `event.event.type` 이 `raw_model_stream_event` 이고 `event.event.data.type` 이 `output_text_delta` 인 것의 `event.event.data.delta` 를 이어 붙입니다.
- 마지막 이벤트 `conversation.finished` 의 `conversation.outputText` 가 완성된 답입니다.
- 이벤트에는 노드 이름 · 도구 호출 같은 Workflow 의 내부 정보가 있습니다. 화면에 필요한 것만 보냅니다.
- 이벤트를 그만 읽어도 실행은 멈추지 않습니다. 중지 버튼은 `stop(대화 id)` 을 부릅니다.

## 상태와 오류

`findConversation` 의 `status` 는 `running`(실행 중) · `ready`(끝남) · `failed`(`failureReason` 에 까닭) · `cancelled`(중단) · `approval_required`(승인 대기) 입니다. 승인은 앱에서 할 수 없습니다.

오류는 `PrismWorkflowError` 이고 문구가 아니라 `code` 로 가릅니다.

| `code` | 뜻 | 할 일 |
| --- | --- | --- |
| `no-grant` · `environment-not-mapped` · `base-environment-not-set` | 연결 · 매핑 · 기준 환경이 빠졌습니다 | 사용자에게 알립니다 — Prism 에서 고칩니다 |
| `workflow-not-published` | Workflow 가 Prism 에 게시되지 않았습니다 | 사용자에게 알립니다 — Agentic AI 에서 게시합니다 |
| `model-not-available` | 고른 모델이 게시의 모델 목록에 없습니다 | `findModels` 로 목록을 다시 받습니다 |
| `conflict` | 그 대화가 이미 실행 중이거나 같은 `idempotencyKey` 를 이미 보냈습니다 | 끝난 뒤 다시 보냅니다 |
| `busy` | 지금 더 실행할 수 없습니다 | 잠시 뒤 다시 하거나 `runInBackground` 를 씁니다 |
| `stream-interrupted` | 이벤트가 중간에 끊겼습니다. 실행은 계속됩니다 | `findConversation` 으로 결과를 봅니다 |
| `invalid-request` · `not-found` | 요청의 값이 잘못됐거나 대화 · 파일이 없습니다 | 코드를 고칩니다 |

오류를 피하려고 가짜 답을 돌려주는 분기를 넣지 않습니다. 모든 메서드와 옵션은 패키지의 README 에 있습니다.
