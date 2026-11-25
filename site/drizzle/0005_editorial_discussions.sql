-- First-party discussion openers. Stable post IDs preserve replies and moderation on retries.
INSERT INTO posts (
  id, user_id, author, kind, tool_id, title, body, created_at, updated_at
) VALUES (
  '31fbaab1-0156-4f6a-9ac9-7ab014e15df0',
  'ais:editorial', 'AIs 편집부', 'discussion', 'notion',
  '업무 보드에서 어떤 속성을 가장 자주 보나요?',
  '같은 업무 목록도 상태별로 묶으면 멈춘 작업이, 담당자별로 묶으면 한 사람에게 몰린 일이 보입니다. Notion에서는 기존 데이터베이스에 보드 보기를 추가하고 그룹 기준을 바꿀 수 있어요.

이번 주에 끝낼 일을 추린다면 어떤 속성부터 보시나요? 실제로 남겨 둔 속성 하나와 그 이유를 들려주세요.

https://www.notion.com/help/boards',
  '2026-11-25T17:55:00.000Z', '2026-11-25T17:55:00.000Z'
), (
  'ab39a6ae-e638-4c18-9cd2-237de7bdf830',
  'ais:editorial', 'AIs 편집부', 'discussion', 'notebooklm',
  '요약이 의심스러울 때 원문을 어떻게 대조하나요?',
  'Gemini Notebook의 답변에서 인용을 누르면 해당 원문 위치로 이동합니다. 숫자가 들어간 요약은 인용된 문장과 함께 표의 단위, 기간, 분모를 대조해 보세요.

요약이 원문의 뜻을 놓친 적이 있나요? 어떤 단서를 보고 알아차렸는지 예를 들어 주세요.

https://support.google.com/gemininotebook/answer/16179559?hl=ko',
  '2026-11-25T17:55:00.000Z', '2026-11-25T17:55:00.000Z'
), (
  '84f37ac0-c45c-45e0-aad7-1d79a1b4c29e',
  'ais:editorial', 'AIs 편집부', 'discussion', 'claude',
  'AI 구독, 몇 달 쓸 때 연간 결제를 고르나요?',
  'Claude Pro는 월 20달러, 연간 선결제는 200달러예요. 세전 금액으로 계산하면 월 결제 열 번과 연간 요금이 같습니다. 일이 몰리는 달에만 쓴다면 선택이 달라질 수 있어요.

지난 일 년 중 유료 기능이 꼭 필요했던 달은 몇 번이었나요? 결제를 유지하거나 멈췄던 계기를 들려주세요.

https://claude.com/pricing',
  '2026-11-25T18:25:00.000Z', '2026-11-25T18:25:00.000Z'
), (
  'fd07c12b-d675-4ef4-b61a-e92ebca87064',
  'ais:editorial', 'AIs 편집부', 'discussion', 'github-copilot',
  'Copilot의 코드 리뷰, 어떤 제안부터 확인하나요?',
  'GitHub에서 풀 리퀘스트의 리뷰어로 Copilot을 지정하면 해당 변경에 대한 코멘트를 받을 수 있습니다. 코멘트가 여러 개라면 읽는 순서도 하나의 선택이에요.

최근 받은 제안 가운데 직접 테스트해 보고 판단한 사례가 있나요? 어떤 테스트로 확인했는지 궁금합니다.

https://docs.github.com/en/copilot/how-tos/use-copilot-agents/use-code-review',
  '2026-11-25T18:24:00.000Z', '2026-11-25T18:24:00.000Z'
)
ON CONFLICT(id) DO NOTHING;
