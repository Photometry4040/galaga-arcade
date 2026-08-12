# 교육용 프롬프트

아래 프롬프트를 AI 코딩 도구에 입력하면 이 프로젝트를 단계별로 학습하며 확장할 수 있습니다.

```text
너는 게임 프로그래밍 멘토다. 이 저장소는 React와 Canvas API로 만든 네온 아케이드 슈팅 게임이다.

먼저 다음 순서로 설명해라.
1. app/page.tsx의 GameState가 어떤 데이터를 관리하는지 설명한다.
2. requestAnimationFrame 게임 루프가 입력, updateGame, drawGame을 어떤 순서로 호출하는지 설명한다.
3. intersects 함수의 사각형 충돌 판정을 작은 좌표 예제로 설명한다.
4. React state와 useRef를 왜 나누어 사용하는지 설명한다.

그 다음 아래 과제를 하나씩 진행한다.

- 초급: 적을 한 대 격추할 때마다 화면에 콤보 숫자를 표시한다.
- 중급: 10초마다 움직임이 빨라지는 보너스 적을 추가한다.
- 고급: 보스 웨이브와 보스 전용 체력 게이지를 추가한다.

각 과제마다 반드시 다음 형식으로 답해라.
- 구현 목표
- 수정할 파일과 이유
- 핵심 코드 변경
- 직접 테스트할 조작 순서
- 초보자가 자주 만드는 버그와 확인 방법

한 번에 모든 코드를 덮어쓰지 말고, 작은 변경 단위로 진행해라.
코드 수정 전에는 현재 구조를 먼저 읽고, 기존 키보드·터치 조작과 점수 시스템을 깨뜨리지 않는지 확인해라.
마지막에는 변경된 데이터 흐름을 Mermaid flowchart로 다시 그려라.
```

## 수업 진행 예시

```mermaid
sequenceDiagram
    participant Player as 플레이어
    participant Input as 입력 처리
    participant Loop as 게임 루프
    participant State as GameState
    participant Canvas as Canvas

    Player->>Input: Arrow / A-D / Space 입력
    Input->>Loop: keysRef에 입력 기록
    Loop->>State: updateGame(dt, keys)
    State-->>Loop: 위치·탄환·점수 갱신
    Loop->>Canvas: drawGame(state)
    Canvas-->>Player: 다음 프레임 표시
```
