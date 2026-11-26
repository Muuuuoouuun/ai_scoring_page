# AIs 서비스 상세 탭 기획

**대상** 2026년 11월 26일 카탈로그 43개 서비스 · AI 앱 17개, 업무용 SaaS 17개, 모델 9개

상세 페이지에서 사용자가 결정할 일은 **내가 하려는 일을 이 서비스로 할 수 있는지, 어떤 조건이 붙는지, 무엇과 비교해 볼지**다. 다섯 탭의 자리는 공통으로 두고 각 서비스의 첫 질문과 비교 단위를 다르게 편집한다.

**11월 26일 구현 반영** · 43개 상세 화면에는 서비스별 대표 기능 세 가지와 요금 구조를 먼저 배치했다. 같은 페이지에서 기능별 조건, 공식 개별 글, 가격, 후기까지 이어서 읽는다. 현재 공개한 로컬 미리보기의 공유 주소는 기존 해시를 사용한다. 아래 다섯 탭과 쿼리 주소는 독립 탭으로 확장할 경우의 설계다.

## 첫 화면에서 바꿀 순서

로컬 ChatGPT 상세를 390 × 844 화면에서 확인했다. 페이지 시작점 기준 제품명은 약 377px, 평가 영역 제목은 743px, 제품 설명은 1,798px, 요금은 2,441px, 유저평은 5,877px에 나타났다. 당시 집계 대상 후기는 0건이었다. 현재 일곱 메뉴는 한 문서 안의 위치를 이동한다. 미평가 영역이 제품 설명 위에 있고 같은 공지가 본문과 우측에 반복된다.

새 첫 화면은 **공식 로고와 제품명 → 대표 업무 한 문장 → 선택을 바꾸는 조건 하나 → 대표 행동 → 탭 → 선택 판단에 필요한 첫 근거** 순서로 읽힌다. 서비스 종류와 용도가 제목 바로 곁에 있다. 저장과 공식 사이트는 헤더의 보조 행동으로 둔다. 문서 분석처럼 검증된 비교 짝이 있는 업무는 비교를, 좌석이 도입 비용을 좌우하는 SaaS는 요금 조건을, 정확히 대응하는 평가가 있는 모델은 해당 순위를 대표 행동으로 연다. 근거가 충분한 비교 짝이 없는 경우 후보를 직접 고를 수 있다.

## 다섯 탭

한눈에 탭의 본문은 스크롤로 이어진다. 제품명 아래에서 먼저 ‘핵심 기능’ 두세 가지를 짧은 문장으로 읽고, 각 항목을 눌러 해당 기능의 조건과 근거로 내려간다. 이어지는 상세에는 실제 게시글 제목을 링크로 표시하고, 개별 글·릴리스 노트 모음·사용 문서를 구별한다. 연관성 있는 개별 글이 없는 기능은 공식 도움말을 연결한다. 가격이나 평가를 먼저 펼칠 필요 없이 이 흐름을 끝까지 읽을 수 있다.

| 탭 · 주소 값 | 사용자가 얻을 답 | 처음 보일 내용과 다음 행동 |
|---|---|---|
| 한눈에 · `overview` | 내 업무에 맞고 비교해 볼 만한가? | 대표 업무 1개, 잘 맞는 경우와 확인할 조건 각 1개. 아래에 근거가 있는 대안과 공통 기능을 배치한다. 후보가 없으면 직접 비교할 도구를 고른다. |
| 기능·조건 · `features` | 내 플랜·파일·권한에서도 되는가? | 대표 과제부터 결과물, 지원 조건, 공식 문서, 확인일 순으로 읽는다. 예외가 결과에 영향을 주면 첫 행에 노출한다. 모델은 ‘기능·성능’으로 표기하고 입력·출력, 실행 환경, 동일 버전 평가를 제공한다. |
| 요금 · `pricing` | 무엇을 기준으로 청구되고 어디서 달라지는가? | 대표 플랜 또는 API 단위, 통화, 결제 주기, 기준일, 공식 요금표를 함께 둔다. 무료 범위, 추가 사용량, 변경·해지 근거가 있으면 이어서 표시한다. |
| 후기·질문 · `reviews` | 나와 비슷한 조건에서 써본 사람은 어떤 경험을 했나? | ‘사용 후기’와 ‘질문’을 구분한다. 후기는 업무·플랜·사용일과 항목별 응답 수를 함께 표시한다. 질문은 답변 여부와 원문으로 연결한다. 작성 시 서비스와 글 종류를 미리 선택한다. |
| 업데이트 · `updates` | 최근 바뀐 점이 내 계정에도 적용되는가? | 제품별 공식 공지를 게시일, 변경 내용, 적용 대상·배포 상태, 원문 순으로 읽는다. 관련 기능 또는 요금 탭으로 연결하고, 전체 기록은 기존 소식 페이지로 보낸다. |

### 세 가지 실제 읽기 흐름

- **ChatGPT에서 PDF를 검토하려는 사람**은 ‘표와 그림이 든 PDF 검토’에서 시작한다. 대화에 직접 올린 파일과 프로젝트·GPT 지식에 보관한 파일의 처리 조건을 확인한 뒤 Claude의 문서 처리 조건과 나란히 본다. 유료 전환이 궁금하면 ‘요금’의 Plus 월 구독료와 API 별도 과금 안내를 확인한다. [파일 업로드 도움말](https://help.openai.com/en/articles/8555545-uploading-files-and-audio-to-chatgpt) · [Plus 구독 안내](https://help.openai.com/en/articles/6950777-what-is-chatgpt-plus)
- **Notion에 팀 위키를 만들려는 운영자**는 문서와 데이터베이스를 함께 편집하는 흐름을 본다. ‘기능·조건’에서 보기·공유 권한을, ‘요금’에서 멤버 좌석, 게스트 초대, 일부 AI 작업의 추가 크레딧을 따로 확인한다. 쓰임이 분명한 좌석 조건을 우측 요약에 올린다. [데이터베이스 안내](https://www.notion.com/help/create-a-database) · [공식 요금표](https://www.notion.com/pricing/us)
- **GPT-6 Astra를 코딩 작업에 연결하려는 개발자**는 모델 버전과 입출력 형식을 확인한다. ‘기능·성능’에서 2026년 11월 24일 AIB 코딩 순위 4위, 지수 127.7과 평균 100 기준을 함께 보고, 해당 모델 행에서 주변 후보를 비교한다. ‘요금’은 API 사용량 단위를 다룬다. [모델 문서](https://developers.openai.com/api/docs/models/gpt-6-astra) · [AIB 코딩 순위](https://www.aib.vote/models/ranking/coding)

## 서비스별 편집표

아래 질문은 각 상세의 대표 과제이자 원문 검수 항목이다. 요금 열은 편집자가 확인해 표시할 단위다. 문서로 확인된 값에만 금액·지원 상태를 붙인다. 후기·질문 열은 해당 서비스에서 받고 싶은 실제 경험을 정한다. 빈 피드에 쓰면 질문 제안으로 표시한다. 업데이트 열에는 현재 편집 데이터에 수록된 공지 한 건과 원문을 연결했다. 날짜는 2026년 게시일이다.

### AI 앱 17개

| 서비스 · ID | 한눈에와 기능 탭에서 먼저 답할 질문 | 요금에서 먼저 확인할 단위 | 후기·질문 주제 | 업데이트에 수록할 공지 · 게시일 |
|---|---|---|---|---|
| ChatGPT · `chatgpt` | 표·그림이 든 PDF를 대화에 올릴 때와 프로젝트에 보관할 때 읽는 범위는? | 개인 구독 월액, 파일 기능 한도, API 별도 | PDF를 어디에 올렸고 어떤 도표를 읽었나 | [채팅 탭에 GPT-6.2 순차 배포](https://help.openai.com/en/articles/6825453-chatgpt-release-notes) · 11.23 |
| Claude · `claude` | 짧은 PDF와 100쪽을 넘는 PDF에서 시각 자료 처리 조건이 어떻게 달라지나? | 개인 구독과 API, 작업·파일 한도 | 페이지 수와 그림 포함 여부 | [연결 앱에서 파일을 주고받는 베타 시작](https://support.claude.com/en/articles/12138966-release-notes) · 11.24 |
| Gemini · `gemini` | 업무 계정에서 메일이나 Drive 자료를 불러오려면 어떤 설정이 필요한가? | 개인 AI 플랜과 Workspace 이용 자격 | 계정 유형과 관리자가 연 기능 | [Gemini 앱에 4 Argon 추가](https://gemini.google/release-notes/) · 10.13 |
| Gemini Notebook · `notebooklm` | 등록한 자료에서 요약의 인용 위치를 찾고 팀에 공유할 수 있나? | 노트북·소스·생성 한도 | 원문을 다시 찾기 쉬웠나 | [슬라이드·영상 생성 전 구성 검토](https://blog.google/innovation-and-ai/products/gemini-notebook/co-create-slides-videos/) · 10.19 |
| Perplexity · `perplexity` | 일반 검색과 심층 조사에서 답의 출처를 어떻게 검토하나? | 무료·Pro 검색 및 조사 한도 | 인용 링크가 실제 주장을 뒷받침했나 | [Ultrafast·로컬 폴더·연결 권한 개선](https://www.perplexity.ai/changelog/ultrafast-computer-models-decisions-api-and-connector-controls) · 10.19 |
| Cursor · `cursor` | 로컬 편집과 원격 에이전트에서 어느 저장소·환경까지 접근하나? | 개발자 좌석과 원격 작업 사용량 | 코드 변경 검토와 실행 비용 | [클라우드 Canvas와 환경 개선](https://cursor.com/changelog/cloud-agent-canvases-and-environments) · 10.16 |
| GitHub Copilot · `github-copilot` | IDE 제안부터 PR 리뷰까지 어떤 작업에 권한과 승인이 필요한가? | 개인·조직 좌석과 포함 요청량 | PR 리뷰에서 반영한 제안 | [모델 정책 REST API 정식 제공](https://github.blog/changelog/2026-10-19-copilot-model-policy-api-for-enterprise-orgs-and-teams/) · 10.19 |
| Midjourney · `midjourney` | 스타일 참조로 시리즈를 만들 때 참조와 공개 범위를 어떻게 설정하나? | GPU 시간, 생성 모드와 플랜 | 같은 스타일을 반복 생성한 조건 | [Thinking Mode 초기 시험](https://updates.midjourney.com/testing-thinking-mode/) · 10.08 |
| Microsoft Copilot · `microsoft-copilot` | 개인 대화와 조직 계정에서 참조할 수 있는 자료는 어디까지인가? | 개인 구독과 Microsoft 365 라이선스 | 어떤 계정·앱에서 업무 자료를 찾았나 | [Copilot 제품군: Home·Code·Autopilot 발표](https://blogs.microsoft.com/blog/2026/09/25/introducing-the-new-copilot-with-home-code-and-autopilot/) · 09.25 |
| Adobe Firefly · `adobe-firefly` | 이미지와 영상 생성에 어떤 모델과 이용 조건이 적용되나? | 미디어·모델별 생성 크레딧 | 작업 종류, 원본 사용 권한, 결과물 | [2026년 9월: 영상 배경 제거](https://helpx.adobe.com/firefly/web/whats-new/new-features/whats-new.html) · 게시일 미확인 |
| Runway · `runway` | 이미지에서 영상을 만들 때 길이와 품질을 어떻게 고르나? | 모델별 생성 초수·크레딧 | 장면 길이와 재생성 횟수 | [MCP에 Mirelo SFX 2.0 추가](https://runway.com/changelog) · 10.15 |
| ElevenLabs · `elevenlabs` | 음성 합성과 전사 중 어떤 출력이 필요하고 음성 사용 권한은 어떻게 확인하나? | 합성 크레딧과 전사 시간 | 사용 언어와 발음 수정 경험 | [Eleven v4·Turbo 출시](https://elevenlabs.io/blog/eleven-v4) · 09.28 |
| Mistral Vibe · `mistral-vibe` | 에이전트가 파일·업무 도구를 쓸 때 환경과 권한은 어디서 설정하나? | 플랜 포함량과 별도 사용량 | 실제로 연결한 도구와 승인 단계 | [Chat·Work를 한 Vibe 경험으로 통합](https://docs.mistral.ai/resources/release-notes) · 09.22 |
| OpenAI dots · `openai-dots` | 연결한 팀 도구에서 반복 업무를 계속 실행할 수 있는 조건은? | 대상 플랜과 에이전트 사용 한도 | 장시간 작업 중 사람이 개입한 지점 | [상시 업무 에이전트 dots 발표](https://openai.com/index/introducing-dots/) · 09.29 |
| Codex in the cloud · `codex-cloud` | 저장소 작업을 원격 환경에서 재현하고 변경을 검토·PR로 넘길 수 있나? | 계정 자격과 원격 작업 사용량 | 환경 재사용 및 PR 검토 경험 | [Codex 공통: GPT-5.5 종료·모델 전환 안내](https://learn.chatgpt.com/docs/changelog) · 10.14 |
| Grok Team Bots · `grok-team-bots` | Slack에서 팀이 공유하는 대화와 개인 대화의 열람 범위는? | Teams·Enterprise 자격과 베타 범위 | 봇을 공유한 채널과 개인 기록 처리 | [Team Bots 공개 베타](https://x.ai/news/team-bots) · 09.28 |
| Grok Build · `grok-build` | 대화로 만든 앱의 프로젝트 기억을 확인·정리하고 결과를 공유할 수 있나? | 무료 시작 범위와 플랜별 사용 한도 | 프로젝트가 다음 작업까지 기억한 내용 | [CLI에 프로젝트 메모리 추가](https://x.ai/news/grok-build-memory) · 09.16 |

### 업무용 SaaS 17개

| 서비스 · ID | 한눈에와 기능 탭에서 먼저 답할 질문 | 요금에서 먼저 확인할 단위 | 후기·질문 주제 | 업데이트에 수록할 공지 · 게시일 |
|---|---|---|---|---|
| Notion · `notion` | 팀 위키와 데이터베이스를 누가 편집하고 외부에 어디까지 공유하나? | 멤버 좌석, 게스트, AI 크레딧 | 팀 규모와 외부 협업 권한 | [Notion Agent 실행 능력과 AI 크레딧 체계 개편](https://www.notion.com/releases/2026-10-19) · 10.19 |
| Figma · `figma` | 디자인 편집자와 개발자에게 인계할 때 각각 어떤 좌석이 필요한가? | 좌석 유형별 월·연 결제 | Dev Mode로 전달한 산출물 | [Config India: 코드 레이어·Specs·Payload 연결](https://www.figma.com/release-notes/) · 10.15 |
| Canva · `canva` | 여러 사람이 같은 브랜드 템플릿과 자산을 편집할 수 있나? | 팀 인원과 브랜드 기능 제공 플랜 | 템플릿 재사용과 승인 경험 | [Meta Muse에서 Canva 디자인 만들기](https://www.canva.com/newsroom/news/canva-meta-muse/) · 09.29 |
| Slack · `slack` | 과거 대화를 어디까지 검색하고 관리자가 기록을 어떻게 보관하나? | 멤버 좌석과 기록 조회 범위 | 실제로 찾아야 했던 메시지의 시점 | [10월: To-dos와 워크플로 에이전트 연결](https://slack.com/help/articles/115004846068-Slack-updates-and-changes.) · 게시일 미확인 |
| Zapier · `zapier` | 다단계 자동화에서 어떤 실행이 청구 작업으로 기록되나? | 성공한 작업 수와 플랜 포함량 | 한 건 처리에 소비한 작업 수 | [9월: 39개 앱 연동 기능·오류 수정](https://community.zapier.com/product-updates/what-s-new-39-updated-integrations-for-september-2026-53860) · 09.28 |
| Make · `make` | 시나리오가 여러 경로로 나뉠 때 실행량이 어떻게 달라지나? | 모듈 실행과 크레딧 | 분기·재실행 전후 소비량 | [Workday 인증·Drive 모듈·monday 에이전트 추가](https://help.make.com/twilio-autopilot-retirement-workday-connections-mondaycom-agents-and-bug-fixes) · 10.16 |
| Linear · `linear` | 이슈와 사이클로 릴리스 범위를 관리하려면 어떤 기능이 필요한가? | 좌석, 연 결제 월 환산액과 결제 주기 | 사이클 마감과 미완료 이슈 처리 | [누적 PR과 실시간 코드 변경 리뷰](https://linear.app/changelog/2026-10-08-stacked-pull-requests) · 10.08 |
| Supabase · `supabase` | 인증·DB·스토리지를 함께 쓸 때 어느 리소스가 먼저 한도에 닿나? | 프로젝트 컴퓨트, 저장량, 활성 사용자·전송량 | 비용이 증가한 리소스와 관측 방법 | [.NET SDK에 OpenTelemetry 계측 추가](https://supabase.com/changelog/dotnet-opentelemetry-support) · 10.14 |
| Vercel · `vercel` | PR 미리보기에서 운영 배포까지 누가 배포하고 빌드·실행 비용은 어디서 보나? | 팀 플랜·좌석과 빌드·런타임 사용량 | 배포 횟수와 빌드 시간 | [기존 Pro 팀의 Standard 빌드, 사용 시간 과금으로 전환](https://vercel.com/changelog/standard-builds-for-existing-pro-teams-have-moved-to-usage-based-billing) · 11.25 |
| Asana · `asana` | 프로젝트 타임라인과 외부 협업에 필요한 권한은? | 멤버 좌석과 게스트 조건 | 부서 간 일정 의존성 관리 | [9월 릴리스: 댓글·필드 복구·업무 분배 개선](https://forum.asana.com/t/asana-release-notes-september-2026/1157124) · 10.01 |
| monday.com · `monday` | 팀원이 같은 보드에서 작업할 때 자동화와 대시보드 범위는? | 구매 좌석 묶음, 최소 수량, 자동화 한도 | 실제 인원과 결제 좌석 수 | [AI Workflows에 사람 승인 단계 추가](https://monday.com/whats-new/whats-new-page) · 08.04 |
| ClickUp · `clickup` | 문서와 프로젝트를 한 공간에 둘 때 어떤 AI 작업을 추가할 수 있나? | 좌석 기본료와 AI 옵션 | 팀에 필요한 기능과 별도 구매 항목 | [4.09: 템플릿 자동화와 실제 가용 시간 반영](https://feedback.clickup.com/changelog) · 10.17 |
| Trello · `trello` | 여러 보드에서 카드를 옮길 때 어떤 규칙을 자동화할 수 있나? | 작업공간·사용자와 자동화 실행 한도 | 반복 규칙이 한도에 걸린 시점 | [Trello 공식 MCP 서버 출시](https://www.atlassian.com/blog/trello/connect-trello-to-your-favorite-ai-assistants-with-trello-mcp) · 07.22 |
| Jira · `jira` | 백로그와 스프린트를 누가 편집하고 진행 상황은 어떻게 공유하나? | 사용자 수 구간과 청구 주기 | 권한을 나눈 팀 규모와 워크플로 | [새 Jira 업무 항목 화면 정식 배포 안내](https://community.atlassian.com/forums/discussion/3287672/general-availability-the-new-jira-work-item-view/p1) · 09.24 |
| Airtable · `airtable` | 같은 베이스를 편집자와 뷰어에게 어떤 형태로 제공할 수 있나? | 유료 편집 권한과 레코드·자동화 한도 | 인터페이스 공유와 편집 권한 | [가을 릴리스: Omni 2.0·MCP와 에이전트 기록](https://community.airtable.com/announcements-6/fall-release-omni-2-0-airtable-canvas-a-bigger-mcp-agent-audit-logs-and-upcoming-agent-permissions-48850) · 10.21 |
| Miro · `miro` | 외부 워크숍 참여자가 보드에서 보기·댓글·편집 중 무엇을 할 수 있나? | 멤버 좌석과 방문자·게스트 조건 | 외부 참가자가 실제로 할 수 있던 일 | [프로토타입 대안 생성과 Claude Design 연결](https://miro.com/changelog/) · 06.22 |
| Microsoft Teams · `microsoft-teams` | 외부 참가자가 회의에 들어오고 녹화·자료에 접근하는 조건은? | Teams 단독과 Microsoft 365 포함 라이선스 | 외부 회의의 입장·녹화·공유 | [8~9월 업데이트: 영상 요약과 회의·통화 개선](https://techcommunity.microsoft.com/blog/microsoftteamsblog/whats-new-in-microsoft-teams--august---september-2026/4556438) · 10.01 |

### 모델 9개

| 모델 · ID | 한눈에와 성능 탭에서 먼저 답할 질문 | 요금에서 먼저 확인할 단위 | 후기·질문 주제 | 업데이트에 수록할 공지 · 게시일 |
|---|---|---|---|---|
| GPT-6 Astra · `gpt-6-astra` | 코딩 작업에서 어떤 추론 강도·입력 형식을 쓸 수 있고 동일 버전 순위는? | API 입력·출력과 처리 등급 | 추론 설정, 코드 과제와 소요 시간 | [Astra API에 Ultrafast 추가](https://developers.openai.com/api/docs/changelog) · 09.29 |
| Claude Fable 5.1 · `claude-fable-5-1` | 긴 코딩·문서 과제에서 시각 입력과 캐시 재사용을 어떻게 조합하나? | 입력·출력, 캐시 작성·읽기 | 반복된 프롬프트 비중과 작업 조건 | [Claude Fable 5.1 출시](https://www.anthropic.com/claude-fable-and-mythos-5-1) · 09.01 |
| Gemini 3.8 Flash · `gemini-3-8-flash` | 멀티모달 입력과 구조화된 출력을 한 흐름에서 사용할 수 있나? | 무료 한도, 입력 종류, 검색 도구 비용 | 입력 형식과 출력 스키마 유지 여부 | [3.7 Flash 요청을 3.8로 자동 연결](https://ai.google.dev/gemini-api/docs/changelog) · 10.08 |
| DeepSeek-V4.1-Flash · `deepseek-v4-1-flash` | 시각 입력과 도구 호출이 추론 모드별로 어떻게 작동하나? | 입력 캐시 적중·미적중과 출력 | 사용한 모드와 이미지·함수 호출 조합 | [Flash-1017 개선판 적용](https://api-docs.deepseek.com/updates/) · 10.17 |
| Claude Opus 5.5 · `claude-opus-5-5` | 복잡한 코드 과제에서 평가에 쓰인 추론 강도와 내 설정이 같은가? | 입력·출력, 캐시, 장문 조건 | 같은 코드 과제에서 설정별 결과 | [Claude Opus 5.5 출시](https://www.anthropic.com/claude-opus-5-5) · 09.22 |
| Claude Sonnet 5.5 · `claude-sonnet-5-5` | 일상 개발 작업의 지연과 결과 품질을 어떤 설정에서 비교할 수 있나? | 입력·출력과 캐시 재사용 비용 | 인터랙티브 작업의 체감 대기 | [Claude Sonnet 5.5 출시](https://www.anthropic.com/claude-sonnet-5-5) · 09.28 |
| GPT-6.1 Sol · `gpt-6-1-sol` | 에이전트 코딩에서 도구 실행 환경과 처리 등급은 무엇이 필요한가? | 100만 입력·출력 토큰, 속도 옵션 | 도구를 연결한 작업과 처리 등급 | [Sol API에 Ultrafast 추가](https://developers.openai.com/api/docs/changelog) · 10.08 |
| Grok 4.7 · `grok-4-7` | 긴 코딩·문서 작업에서 기본 모델과 빠른 변형의 정확한 ID는? | 변형별 입력·출력 단가 | 호출 ID, 결과물과 소요 시간 | [Grok 4.7 출시](https://x.ai/news/grok-4-7) · 09.21 |
| Grok Voice Transcribe 2.0 · `grok-voice-transcribe-2` | 녹취 파일과 실시간 음성에서 화자·시간 정보를 어떻게 얻나? | 오디오 시간당 배치·스트리밍 요금 | 언어·채널 수·화자 구분 경험 | [전사 1.0 요청을 2.0으로 전환](https://docs.x.ai/developers/release-notes) · 10.02 |

## 화면과 상호작용

- **데스크톱**은 본문 최대 1,160px, 읽기 열 약 68%, 근거 요약 열 약 32%로 설계한다. 공식 로고 64–72px를 제목 왼쪽에 두고 유형·제공사를 먼저 읽게 한다. 우측은 현재 탭에서 참조할 날짜·출처·비교 행동만 담는다. 서비스별 공지나 평가를 양쪽에 반복 배치하지 않는다.
- **모바일**은 한 열이다. 로고 48–56px, 좌우 여백 16–20px, 본문은 16px를 기준으로 한다. 320px에서는 ‘개요 / 기능 / 요금 / 후기·질문 / 소식’을 한 줄에 두고 접근성 이름과 화면 제목에 전체 탭명을 유지한다. 고정 헤더 아래에서 제목과 키보드 포커스가 가려지지 않게 한다. 장르 태그는 본문 아래 탐색 링크로 이동한다.
- **시각 언어**는 Paperlogy, 본문 잉크색 `#162039`, 링크와 활성 탭에 파랑 `#1749e7`, 핵심 판단 조건 한 곳에 연노랑 `#ffe56d`를 사용한다. 인증된 제품 로고를 독립 요소로 놓고, 모델 고유 로고가 없으면 제공사 로고와 정확한 모델명을 붙인다. 기존 사선 3D 배경은 헤더 가장자리에서 약하게 보인다. 상단에 여러 금·은·동 단상을 다시 쌓지 않고, 순위가 확인된 모델만 출처 있는 순위 행으로 연결한다.
- **간격**은 출처와 해당 주장 사이 6–8px, 한 과제 안의 행 사이 12–16px, 서로 다른 판단 사이 28–40px를 출발값으로 둔다. 최신 공지와 질문은 날짜·제목·조건이 정렬된 목록이다. 카드의 반복, 장식 라벨, 본문을 가로지르는 배경 그림을 피한다. 카드 안의 정보 우선순위와 커뮤니티 목록의 간격을 참고한다. [Mobbin 카드 패턴](https://mobbin.com/glossary/card) · [Dribbble 커뮤니티 피드](https://dribbble.com/shots/25457462-Forum-Community-Feed)

## 데이터와 주소 계약

| 화면 | 기존 데이터로 구현할 규칙 |
|---|---|
| 설명과 기능 | 카탈로그의 종류·대표 업무·기능·제약에 공식 편집 데이터의 조건·원문을 결합한다. 중복 기능은 업무와 근거를 기준으로 편집한다. ‘조건부’ 옆에 필요한 플랜·권한·환경을 쓴다. 출처를 검증할 수 없으면 ‘공식 조건 확인 중’으로 표시한다. |
| 요금 | 구조화된 구독 데이터는 20개다. 19개에 월 결제액이 있고 Linear는 연 결제 월 환산액만 있다. 나머지 23개는 카탈로그 요금 문구·원문을 확인해 자체 단위로 제공한다. 확인된 전사 시간당·API 토큰당 요금도 여기에 해당한다. 빈 필드를 무료, 월 $0, 견적 문의로 자동 변환하지 않는다. 금액 옆에 통화·대상·기간·확인일을 둔다. |
| 순위와 평가 | 모델 ID·버전·평가 설정이 대응하는 출처별 기록만 연결한다. 외부 모델 점수, AIs 직접 평가, 사용자 5점 응답, 앱스토어 평점의 이름·모수·척도를 따로 보존한다. 직접 평가가 검수되면 과제·방법·평가일과 함께 공개한다. 앱 상세에는 공식 근거가 있을 때 연결 모델을 링크한다. [Artificial Analysis 모델 비교](https://artificialanalysis.ai/ko/models) · [모켓 모델 순위](https://www.moket.kr/rankings) · [AIB 종합 평가](https://www.aib.vote/models/ranking/overall) |
| 후기와 질문 | 계정·도구별 최신 공개 후기 한 건을 선택한 후 업무·플랜 조건을 적용하는 기존 집계를 유지한다. 항목별 응답 1–4건에 ‘소수 응답’, 0건에 ‘아직 응답 없음’을 표시한다. 후기는 있으나 점수가 비어 있는 경우, 조건 검색 결과 없음, 로딩 실패·재시도를 구분한다. 질문·편집부 토론은 후기 평균과 건수 집계에서 제외한다. |
| 업데이트 | 편집 데이터 43개 중 대표 공지 41개에 게시일이 있다. Slack과 Adobe Firefly의 해당 기록은 ‘게시일 미확인’이며 확인일과 함께 제공한다. 날짜 미상 공지는 날짜가 있는 최신 공지 사이에 임의로 끼우지 않는다. 제공사 공통 소식은 해당 서비스 영향이 확인됐을 때 노출한다. |

- 기본 주소는 `/tools/:id`다. 나머지 탭은 `?tab=features|pricing|reviews|updates`로 공유하고, 직접 진입·새로고침 때 서버에서 해당 본문을 전달한다. 페이지 링크에는 `aria-current="page"`를 사용한다. 뒤로 가면 이전 탭과 조건을 복원한다.
- 이전 해시는 본문을 연 뒤 해당 항목에 포커스를 둔다. `#overview`와 `#related`는 한눈에, `#features`와 `#feature-details`는 기능·조건, `#pricing`은 요금, `#ratings`와 `#reviews`는 후기·질문, `#official`은 업데이트로 연결한다. 직접 평가가 있으면 `#ratings`에서 그 근거를 먼저 보여 준다. 명시한 탭과 해시가 충돌하면 탭을 우선한다.
- ChatGPT의 문서 비교는 `/compare?ids=chatgpt,claude&focus=documents#documents`로 두 제품과 업무를 넘긴다. 모델 순위는 예를 들어 `/ranking?view=coding#model-gpt-6-astra`로 정확한 행을 연다. 확인된 짝이 없을 때는 `/compare?ids=<id>`에서 비교 대상을 고른다.
- 후기·질문 작성은 기존 `/community?write=review&tool=<id>`와 `/community?write=question&tool=<id>`를 연결한다. 후기와 질문의 필터·스크롤을 복원하고, 비로그인 사용자는 기존 작성·로그인 흐름을 따른다. 키보드로 탭 링크·근거 원문·작성에 접근할 수 있게 한다.

## 구현 순서와 합격 기준

1. ChatGPT·Notion·GPT-6 Astra에 공통 탐색과 각 유형의 대표 과제를 적용한다. 기존 해시, 비교·순위 링크, 요금·리뷰 빈 상태부터 검증한다.
2. 나머지 40개에 편집표를 적용한다. Linear의 연 결제만 있는 경우, Slack·Firefly의 게시일 미상, 음성 전사의 시간당 과금, 동일 계열 내 모델 버전 불일치를 별도 검수한다.
3. 기존 매시간 점검에서 상세를 평가할 때 아래 다섯 축을 각 100점 만점으로 기록한다. 점수에는 기기 너비, 시나리오, 화면 근거, 발견한 병목, 수정 후 재현 결과를 붙인다. **각 축 90점 이상**이 목표다.

| 평가 축 | 배점 100점의 판단 기준 | 합격을 가르는 확인 과제 |
|---|---|---|
| 본질·의사결정 | 대표 업무 35, 제약 35, 다음 행동 30 | 첫 화면에서 서비스 종류·대표 업무·제약을 말하고 비교 또는 공식 근거를 두 번 이내 조작으로 연다. |
| 여백·타이포·이미지 | 시선 순서 35, 가독성 35, 로고·배경 분리 30 | 320·390·768·1440px에서 줄 잘림·가로 넘침 없이 읽힌다. 꾸밈이 제품명이나 근거보다 강하지 않다. |
| 배치·탐색 | 탭 발견 30, 주요 흐름 40, 복귀·키보드 30 | 모바일 5개 탭을 모두 찾고 요금 확인일과 후기 작성에 도달한다. 뒤로 가기·기존 해시·보이는 포커스·44px 터치 영역을 확인한다. |
| 로고·순위 | 제품 식별 35, 버전 일치 35, 출처·척도 30 | ChatGPT 앱과 OpenAI 모델을 구별한다. 모델 행에서 제공사, 정확한 버전, 수치의 기준과 날짜를 설명할 수 있다. |
| 소식·데이터 신뢰 | 게시일·확인일 30, 이용 대상·배포 조건 35, 근거·결측 35 | 게시일 미상, 미평가, 소수 표본, 조회 실패를 구분하고 근거 원문에 도달한다. |

잘못된 제품 로고, 다른 버전의 순위 연결, 금액·표본·게시일 오표기, 모바일에서 접근할 수 없는 탭이 하나라도 확인되면 해당 축을 재검수한다. 각 점수는 실제 구현된 화면과 사용 경로에서 측정한다.
