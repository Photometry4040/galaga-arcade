# GALAGA // NEON RAIDERS

브라우저에서 실행되는 교육용 네온 아케이드 슈팅 게임입니다. React와 Canvas API만으로 플레이어 이동, 발사, 적 편대, 충돌 판정, 웨이브, 점수, 게임오버를 구현했습니다.

## 실행하기

```bash
npm install
npm run dev
```

브라우저에서 `http://localhost:3000`을 열면 게임을 시작할 수 있습니다.

배포 빌드와 코드 품질 검사는 다음 명령으로 확인합니다.

```bash
npm run lint
npm run build
```

## 조작법

| 조작 | 기능 |
| --- | --- |
| `←` / `→` | 우주선 이동 |
| `A` / `D` | 우주선 이동 |
| `Space` | 발사 |
| `P` | 일시정지 / 재개 |
| 모바일 버튼 | 이동 / 발사 |

## 코드 구조

```mermaid
flowchart TD
    A[app/page.tsx<br/>Home 컴포넌트] --> B[React UI 상태]
    A --> C[Canvas 렌더링]
    A --> D[입력 이벤트]
    A --> E[게임 루프]

    D --> D1[키보드<br/>Arrow / A-D / Space / P]
    D --> D2[터치 버튼]
    D1 --> F[keysRef]
    D2 --> F
    F --> E

    E --> G[updateGame]
    G --> G1[플레이어 이동]
    G --> G2[총알 이동 및 발사]
    G --> G3[적 편대 이동]
    G --> G4[적 탄환 생성]
    G --> G5[충돌 판정]
    G --> G6[점수 / 목숨 / 웨이브 갱신]
    G6 --> H[GameState]
    H --> C
    C --> C1[drawShip]
    C --> C2[drawEnemy]
    C --> C3[drawGame]

    G6 --> I{목숨 0?}
    I -- 아니오 --> E
    I -- 예 --> J[게임오버 화면]
    J --> K[최고 점수 localStorage 저장]
```

### 주요 파일

- `app/page.tsx`: 게임 상태, 게임 루프, 입력 처리, Canvas 그래픽
- `app/globals.css`: 네온 아케이드 화면, 반응형 레이아웃, 모바일 조작 버튼
- `app/layout.tsx`: 페이지 제목과 메타데이터
- `docs/EDUCATIONAL_PROMPT.md`: 게임을 직접 확장해 보는 교육용 프롬프트

## 학습 포인트

1. `requestAnimationFrame`으로 매 프레임 게임을 갱신하는 방법
2. Canvas 좌표계에서 플레이어와 적을 그리는 방법
3. 사각형 영역 충돌 판정으로 총알과 적을 연결하는 방법
4. React state와 `useRef`를 나누어 UI와 실시간 게임 데이터를 관리하는 방법
5. 브라우저 `localStorage`로 최고 점수를 유지하는 방법

## 라이선스

교육 및 개인 학습용 프로젝트입니다.
