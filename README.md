# POKÉ//DUEL

PC와 모바일 브라우저에서 친구와 함께 즐기는 **2인 온라인 사이드뷰 격투 게임** 프로토타입입니다.
좌우 이동, 점프, 앉기, 가드로 서로의 공격을 읽고 90초 안에 먼저 상대의 HP를 깎아보세요.

## ▶ 플레이하기

**https://choyunjang10.github.io/poketobattle/**

혼자 해보려면 로비의 **CPU와 연습 대전**에서 난이도를 고르면 바로 시작됩니다.

친구와 대전하려면:

1. 두 사람이 같은 주소로 접속합니다.
2. 한 명은 **새 방 만들기**, 다른 한 명은 같은 방 코드로 **코드로 입장**을 누릅니다.
3. 카운트다운이 끝나면 대전이 시작됩니다.

> 처음 접속했는데 화면이 예전 그대로라면 `Ctrl + Shift + R`(강력 새로고침)을 눌러주세요.
> 로비 상단에 `OFFLINE LOBBY`가 계속 보이면 서버 연결이 안 된 상태이니 아래 [문제 해결](#문제-해결)을 확인하세요.

## 주요 기능

- 파이터 6명 중 선택 (기본: 오리지널 몬스터 볼티, 엠버, 마린, 리피, 플러프, 쉐이드)
- 방 코드로 1대1 매칭 (한 방에 2명까지)
- **CPU 연습 대전** (EASY / NORMAL / HARD) — 서버 연결 없이 로비에서 바로 시작
- 좌우 이동 · 점프 · 앉기 · 가드 · 일반 공격 · 특수기
- 90초 제한 시간, 시간 종료 시 남은 HP가 높은 쪽 승리
- PC 키보드와 모바일 가상 컨트롤러 모두 지원
- Supabase Realtime(Broadcast, Presence)으로 위치와 공격 이벤트 동기화
- 스프라이트 시트(PNG)로 캐릭터 그림 교체 가능
- GitHub Pages 정적 배포

## 조작법

### PC

| 키 | 동작 |
| --- | --- |
| `A` `D` (또는 ← →) | 좌우 이동 |
| `W` / `Space` / ↑ | 점프 |
| `S` / ↓ | 앉기 |
| `J` | 일반 공격 |
| `K` | 특수기 (투사체) |
| `L` (누르고 있기) | 가드 |

### 모바일

- 왼쪽 조이스틱: 좌우 이동, 위로 점프, 아래로 앉기
- **GUARD**: 누르고 있는 동안 가드
- **SKILL**: 특수기
- **ATTACK**: 일반 공격

## 전투 규칙

- **중단 공격**: 서 있을 때 `J`. 앉아 있는 상대에게는 빗나갑니다.
- **하단 공격**: 앉은 상태에서 `J`. 점프 중인 상대에게는 빗나갑니다.
- **특수기**: 서서 쓰면 가슴 높이, 앉아서 쓰면 낮게 날아갑니다. 앉기나 점프로 피할 수 있습니다.
- **가드**: 앞쪽에서 오는 공격의 피해를 크게 줄입니다. 가드 중에는 움직일 수 없습니다.
- 특수기는 재사용 대기시간이 길고, 파이터마다 이동 속도·공격력·HP·투사체 속도가 다릅니다.

## 캐릭터 스프라이트 교체

기본 상태에서는 코드로 그린 오리지널 몬스터가 나옵니다. `sprites/<캐릭터키>.png` 시트를 넣으면 그 캐릭터만 자동으로 교체됩니다.

- 시트 규격과 템플릿: [`sprites/README.md`](sprites/README.md), `sprites/_template.png`
- 캐릭터 키·이름·능력치: `app.js`의 `POKEMON` 표
- 크기·발 위치·애니메이션 속도: `app.js`의 `SPRITE` 설정
- 도트 변환: `app.js`의 `PIXEL_SCALE`(기본 3). 고해상도 일러스트 스프라이트를 쓸 때는 `1`로 바꾸세요.

## 직접 배포하기

### 1. Supabase 설정

1. [Supabase](https://supabase.com/)에서 새 프로젝트를 만듭니다.
2. **Project Settings → Data API**에서 Project URL을, **Project Settings → API Keys**에서 **Publishable key**(`sb_publishable_...`)를 복사합니다.
3. `config.js`에 입력합니다.

```js
window.GAME_CONFIG = {
  SUPABASE_URL: "https://YOUR-PROJECT.supabase.co",
  SUPABASE_KEY: "sb_publishable_xxxxxxxx"
};
```

**주의**

- `SUPABASE_URL`은 `.supabase.co`까지만 적습니다. 끝에 `/rest/v1/` 같은 경로를 붙이면 실시간 연결이 실패합니다.
- 브라우저에 공개해도 되는 **publishable(anon) key**만 넣으세요. `sb_secret_` 또는 `service_role` 키는 절대 넣으면 안 됩니다.
- 별도 테이블이나 SQL은 필요 없습니다. 프로젝트에서 Realtime을 사용할 수 있으면 됩니다.

### 2. GitHub Pages 배포

1. `index.html`, `style.css`, `theme.css`, `app.js`, `config.js`, `sprites/` 폴더를 저장소 **최상위(root)** 에 올립니다.
2. 저장소 **Settings → Pages**에서 `Deploy from a branch`, `main` / `/ (root)`를 선택합니다.
3. 1~2분 뒤 `https://<GitHub 아이디>.github.io/<저장소 이름>/` 주소로 접속할 수 있습니다.

## 문제 해결

| 증상 | 확인할 것 |
| --- | --- |
| `OFFLINE LOBBY` / "서버 연결이 끊겼어" | `config.js`의 URL 끝에 `/rest/v1/`이 붙어 있지 않은지, Supabase 프로젝트가 **Paused** 상태가 아닌지 확인 |
| 수정했는데 그대로임 | 배포가 끝날 때까지 1~2분 대기 후 `Ctrl + Shift + R` |
| `Invalid API key` | publishable key를 정확히 복사했는지, 앞뒤 공백이 없는지 확인 |
| `401` / `403` | Supabase 프로젝트의 Realtime 사용 가능 여부 확인 |
| 방에 입장할 수 없음 | 이미 두 명이 있는 방입니다. 새 방 코드를 사용하세요 |
| 스프라이트가 안 바뀜 | 파일 이름이 `sprites/<캐릭터키>.png`와 정확히 같은지, 시트 크기가 1152×1728인지 확인 |

원인을 정확히 보려면 브라우저에서 `F12` → **Console** 탭의 빨간 에러 문구를 확인하세요.

## 파일 구성

```
index.html   화면 구조
style.css    스타일
app.js       로비, 실시간 동기화, 격투 로직, 캔버스 렌더링
config.js    Supabase URL / 공개 키 설정
sprites/     캐릭터 스프라이트 시트 (선택)
```

## 프로토타입 한계

브라우저끼리 상태와 이벤트를 주고받는 프로토타입입니다. 피격 판정을 클라이언트에서 처리하므로 치트 방지, 서버 권위 판정, 랭킹·계정 저장, 매치메이킹은 포함하지 않습니다. 공개 경쟁 서비스로 확장하려면 서버 측 게임 로직과 검증이 필요합니다.
