# 03. 기술 타당성 조사: 아트 파이프라인·저장·스택

조사일: 2026-12-30. 별도 표기가 없으면 모든 확인 날짜는 2026-12-30이다.

**근거 등급**
- **[원문]** 원문·소스코드·데이터를 직접 열어 읽음
- **[검색]** 원문 접속이 막혀 검색 결과의 발췌·요약으로만 확인
- **[실험]** 이 컨테이너에서 직접 측정
- **[판단]** 출처 없는 설계 판단

이 세션에서는 `webkit.org`, `developer.mozilla.org` 직접 접속이 네트워크 설정으로 막혔다. MDN은 GitHub 원본, WebKit은 공개 소스코드, 브라우저 지원표는 npm의 `@mdn/browser-compat-data` 8.1.14(2026-12-17 생성, 이하 BCD)로 대신했다. **실제 iPad·iPhone·안드로이드 기기에서는 아무것도 시험하지 못했다.**

---

## 0. 결론

1. **아트 경로**: 부팅할 때 Canvas2D 코드로 수채 질감 부위를 한 번 그려 텍스처로 굽고, 실행 중에는 **PixiJS v8 메시**로 변형해 움직인다. 움직임은 스프링·IK·유틸리티 AI로 만든다.
2. **질감은 코드만으로 된다. 남은 문제는 형태와 매력이다.** 시제품에서 종이결·물감 번짐·털은 첫 시도에 나왔지만, 머리가 네모나고 털이 뻣뻣했다. 캐릭터 시트를 반복 검수하는 공정이 일정의 중심이어야 한다.
3. **저장**: IndexedDB + 홈 화면 설치 + 파일 백업. iOS는 Safari 탭과 홈 화면 앱의 저장소가 서로 분리되므로 **"먼저 설치하고 시작"** 흐름이 필수다.
4. **계정은 나중에, 부모 계정으로.** 지금은 서버로 아무것도 보내지 않는다. 세이브 형식만 동기화가 가능하게 설계한다.

---

## 1. 아트·애니메이션 경로 비교

### 1.1 비교표

| 경로 | 저작툴 없이 가능? | 품질 상한 | 저가 태블릿·iOS 성능 | 외형 변형 | 사진 찍기 |
|---|---|---|---|---|---|
| (a) SVG + JS 리그 | 가능 | 중. 깔끔한 벡터풍. 질감을 필터로 내면 비용이 커짐 | 필터 없이는 무난할 것으로 추정, 필터는 위험(3장) | 매우 쉬움(path 파라미터) | 번거로움(직렬화 후 이미지로 변환) |
| (b) Canvas2D 스켈레탈 | 가능 [실험] | 중상. 질감은 좋으나 이미지 변형이 이동·회전·크기·기울임뿐이라 말랑한 휨과 고개 돌리기가 어려움 | 미측정(기기) | 쉬움(다시 굽기) | 가장 쉬움(`toBlob`) |
| **(c) PixiJS/WebGL + Canvas2D 굽기** | **가능 [실험]** | **상. (b)의 질감에 메시 변형을 더함. 텍스처 1장으로 고개 돌리기 가능** | 메시 계산은 가벼움 [실험]. GPU 쪽은 기기 미측정. 컨텍스트 손실 대응 필요 | 쉬움(다시 굽기 + 비율 파라미터) | 쉬움(`renderer.extract`) |
| (d) Rive | 2026년에 새로 열림: RML(텍스트) → `.riv` 컴파일 CLI [검색] | 상 | 미측정 | 제약 있음 | 미확인 |
| (d) Spine | JSON을 코드로 쓰는 것은 가능하나 런타임에 라이선스 필요 [검색] | 상(사람 애니메이터 전제) | 미측정 | 스킨 교체 방식 | (c)와 동일 |
| (d) Lottie | JSON 작성 가능 | 중하. 정해진 재생용이라 실시간 반응에 부적합 [판단] | 미측정 | 어려움 | 보통 |
| (e) AI 이미지 + 부위 분할 | 부분적 | 정지화면은 최상일 수 있음. 부위 간 일관성, 가려진 부분 복원, 아기→어른 변형이 난점 [판단] | (c)와 동일 | 어려움(개체마다 재생성) | (c)와 동일 |

### 1.2 근거

**용량**(esbuild로 최소화 후 gzip) [실험]

| 항목 | gzip |
|---|---|
| PixiJS 8.24.0 (Sprite, MeshPlane, MeshRope, RenderTexture 사용, 전체 청크) | 171 KB |
| Rive 2.61.0 canvas용 wasm / webgl2용 wasm | 1,015 KB / 1,186 KB |
| React 19.3.1 + react-dom | 69 KB |
| Svelte 5.63.1 (빈 앱) / Preact 11.3.0 | 20 KB / 5 KB |

**Rive**
- `.rml` 텍스트 하나가 Rive 파일 전체를 기술하고 CLI가 `.riv`로 컴파일한다. 로컬 빌드와 미리보기는 무료·무계정. [검색] https://rive.app/docs/cli/overview · https://community.rive.app/c/announcements/introducing-the-rive-cli-and-rml
- 무료 플랜 내보내기에는 Rive 스플래시가 붙고 유료 플랜은 월 $9부터다. 런타임은 MIT. [검색] https://rive.app/pricing
- 공식 MCP는 Windows·macOS 데스크톱 에디터에서만 동작한다. [검색] https://rive.app/docs/editor/ai/mcp
- 미확인: 리눅스 컨테이너에서 CLI가 도는지, 뼈대·메시를 RML로 쓰는 실제 난도.
- 채택하지 않은 이유 [판단]: 판다마다 외형을 파라미터로 새로 만드는 것이 핵심인데, 완성 파일을 재생하는 구조와 맞지 않는다. 용량도 약 6배다.

**Spine**
- 런타임을 앱에 넣으려면 Spine 라이선스가 필요하다. 런타임을 포함한 에디터 대체 도구는 금지된다. [검색] https://esotericsoftware.com/forum/d/29657-spine-runtimes-licence · http://en.esotericsoftware.com/spine-editor-license
- 가격은 자료끼리 어긋나 미확인.

**AI 이미지 분할**
- See-through(SIGGRAPH 2026)는 애니메이션풍 인물 이미지 1장을 최대 23개 레이어로 나누지만, 리깅은 하지 않는다고 스스로 밝힌다. 판다에 통하는지는 미확인. [검색] https://arxiv.org/abs/2602.03749 · https://github.com/shitagaki-lab/see-through

**공개 벤치마크**: iPad Safari에서 SVG·Canvas·WebGL을 비교한 최신 자료는 찾지 못했다. 성능은 실기기 시험으로만 확정할 수 있다.

### 1.3 시제품 실험 [실험]

위치: `/tmp/claude-0/s/382213575058/scratchpad/tech/exp/` (임시 폴더라 지워질 수 있음)

**A. Canvas2D 굽기** (`panda.js`, gzip 4.8 KB, 결과 `a.png`, `b.png`)
- 엄마·아빠·아기 2마리를 머리 비율, 눈무늬 크기·각도, 귀, 볼, 털색, 홍조 파라미터만 바꿔 생성했다.
- 스프링, 2-bone IK, 호흡, 눈 깜빡임, 대나무 먹기 동작을 넣었다.
- 굽는 시간: 배경 35~57 ms, 판다 4마리 119~126 ms(이 컨테이너, 표시 배율 2배, 화소를 되읽어 렌더링 완료를 강제한 값). 저가 태블릿에서는 더 걸리므로 로딩 화면에서 나눠 굽는다.
- 텍스처 메모리는 가장 큰 판다 기준 약 2.8 MB.
- **장점**: 종이결, 가장자리 번짐, 배경 대나무가 동화풍으로 나왔다. 판다는 팔다리가 검어 관절 이음매가 거의 보이지 않는다.
- **한계**: 머리가 상자처럼 각지고 털이 바늘처럼 뻣뻣하다. 표정이 굳어 있다. 그대로 쓸 수준이 아니다.

**B. PixiJS 메시 변형** (`pixi.html`, 결과 `px1.png`)
- A에서 구운 머리 텍스처 **1장**을 12×12 메시에 입혀 좌·우·상·하로 고개를 돌렸다. 눈무늬와 볼이 얼굴 곡면을 따라 움직여 입체감이 났다. 납작 웅크리기도 확인했다.
- 판다 4마리의 메시 계산: CPU를 6배 느리게 해도 프레임당 0.1 ms 수준(타이머 해상도 한계 근처).
- WebGL 컨텍스트를 강제로 잃게 한 뒤 복구하자 화면이 **픽셀 단위로 동일**했다. 단, Chromium의 소프트웨어 GPU 결과이며 iOS 결과가 아니다.
- 1536 px 폭 장면을 JPEG로 저장: 189 KB, 293 ms(소프트웨어 GPU).

**C. SVG 필터 비용** (판다 크기 묶음 6개, 도형 240개, 3회 반복)

| 방식 | 프레임당 전체 CPU 시간 |
|---|---|
| SVG, 필터 없음 | 8.5~9.3 ms |
| SVG + feTurbulence + feDisplacementMap | 30.4~32.8 ms (**약 3.5배**) |

같은 실험에서 Canvas2D 수치도 쟀지만 그린 장면이 다르고 GPU 없는 환경의 전송 비용이 섞여 **비교 근거로 쓰지 않는다**.

### 1.4 권고

**(c) PixiJS v8 메시 + Canvas2D 굽기.**
- 질감 생성과 움직임이 분리된다. 나중에 AI 이미지나 사람이 그린 그림으로 텍스처만 바꿔도 리그는 그대로 쓴다. 이것이 (e)로 넘어갈 보험이 된다.
- 판다 외형 데이터(숫자 묶음)만 저장하면 언제든 같은 모습을 다시 굽는다. 아기가 부모를 닮는 계산도 숫자의 혼합으로 끝난다.
- PixiJS 8.16에 실험적 Canvas 렌더러가 다시 들어왔다. 다만 메시 지원 범위는 미확인이다. [검색] https://pixijs.com/blog/8.16.0

### 1.5 이 권고가 틀렸음을 보여줄 조건

아래 기준값은 제안값이다 [판단].

| 반증 조건 | 시험 방법 | 틀렸을 때 |
|---|---|---|
| 저가 태블릿에서 판다 5마리 + 배경이 평균 50 fps 미만 | 실기기 5분 구동 | 해상도 배율을 1.5로 제한 → 배경 분리 → 그래도 안 되면 (b) |
| iOS 홈 화면 앱에서 백그라운드 왕복 20회 중 1회라도 화면이 복구되지 않음 | 실기기 | 렌더러 재생성, 안 되면 (b) |
| 캐릭터 시트를 3차까지 고쳐도 joy가 "귀엽다"고 하지 않음 | 시안 검수 | 텍스처 공급만 (e)로 교체, 리그 유지 |
| 구르기·나무타기에서 이음매나 찌그러짐이 눈에 띔 | 동작 영상 검수 | 자세별 전용 그림(옆모습, 등)을 추가로 굽기 |

---

## 2. 절차적 캐릭터 애니메이션 기법

| 기법 | 쓰임 | 참고 |
|---|---|---|
| 2차 동역학 스프링 | 고개·귀·볼살·배가 한 박자 늦게 따라옴. 주파수·감쇠·초기 반응 3개 값이 곧 성격이 됨 | t3ssel8r, "Giving Personality to Procedural Animations using Math"(2022) [검색] https://hackaday.com/2022/06/30/a-math-based-personality-for-games |
| 스프링 기초 | 웹 구현 입문 | https://joshwcomeau.com/animation/a-friendly-introduction-to-spring-physics/ [검색] |
| 해석적 2-bone IK | 손을 대나무·입·나무줄기에 정확히 붙임. 굽는 방향 선택 가능 | Ryan Juckett [검색] https://ryanjuckett.com/analytic-two-bone-ik-in-2d |
| 적은 키 포즈 + 절차적 보간 | 앉기·눕기·구르기 등 핵심 자세 몇 개만 정의 | David Rosen, GDC 2014 [검색] https://gdcvault.com/play/1020049/Animation-Bootcamp-An-Indie-Approach |
| 말랑한 생물 표현 | 물리 뼈대 위에 그림을 얹는 방식 | Rain World 발표 [검색] https://gamedeveloper.com/art/video-animating-i-rain-world-i-and-its-many-squishy-stretchy-creatures |
| squash & stretch | 앉을 때 배가 퍼지고 착지 때 눌림. 부피 유지(세로를 줄이면 가로를 늘림) | https://joshwcomeau.com/animation/squash-and-stretch [검색] |
| 욕구 기반 유틸리티 AI | 배고픔·졸림·장난기 점수로 행동 선택. 사물이 "먹을 수 있음" 같은 신호를 내보냄. 상위 후보 중 무작위 선택으로 기계적인 느낌을 줄임 | 심즈 분석 [검색] https://gameindustrylibrary.com/documents/gmtk-the-genius-ai-behind-the-sims |

**권고 구조** [판단]

```
욕구·성격 → 유틸리티 AI(무엇을 할까) → 행동 상태머신(앉기→집기→먹기→하품)
  → 자세 블렌딩(목표 관절값) → IK(손·발 고정) → 스프링(지연·출렁임)
  → 항상 켜진 층(호흡·깜빡임·귀 움찔·시선) → 메시 변형
```

- 행동 선택은 유틸리티 AI, 한 행동 안의 순서는 상태머신이 맡는다. behavior tree는 이 규모에 과하다.
- 성격은 두 곳에만 넣는다. 유틸리티 가중치(무엇을 자주 하나)와 스프링 값(어떻게 움직이나).
- 스프링은 고정 시간 간격(1/120초)으로 계산하고, 탭 복귀 시 밀린 시간은 버린다.
- 난수는 시드를 고정할 수 있게 한다. 그래야 Playwright로 같은 장면을 다시 찍어 비교할 수 있다.

---

## 3. 수채화·손그림 질감

### 3.1 SVG 필터의 실상
- WebKit 27.3 계열 소스에서 **가속 필터 렌더링(`AcceleratedFiltersEnabled`)은 `unstable`, 기본값 `false`**다. 이 스위치만 보면 필터가 가속 경로를 기본으로 타지 않는다. 최종 출하 설정은 미확인. [원문] https://raw.githubusercontent.com/WebKit/WebKit/safari-7626-branch/Source/WTF/Scripts/Preferences/UnifiedWebPreferences.yaml
- iOS에서 feTurbulence + feDisplacementMap 애니메이션이 매우 느리다는 보고, feTurbulence 그레인이 WebKit에서 느리다는 버그 보고가 있다. [검색] https://greensock.com/forums/topic/33075-gsap-and-feturbulence-mobile-performance/ · https://bugs.webkit.org/show_bug.cgi?id=287982
- **Canvas2D의 `ctx.filter`는 Safari에서 기본으로 꺼져 있다**(18부터 플래그). blur 등을 이것에 의존하면 iPad에서만 그림이 달라진다. [원문] BCD, https://www.npmjs.com/package/@mdn/browser-compat-data

### 3.2 권고: 부팅 때 한 번 굽기
시제품에서 `ctx.filter` 없이 아래만으로 구현했다. [실험]
1. **번짐**: 변형한 다각형을 4~5% 투명도로 겹친다. Tyler Hobbs 기법. [검색] https://www.tylerxhobbs.com/words/a-guide-to-simulating-watercolor-paint-with-generative-art
2. **물감 가장자리**: 도형 안쪽에 굵기가 다른 어두운 선을 겹친다.
3. **종이결**: 노이즈 텍스처를 `multiply`로 얹는다.
4. **털·연필선**: 외곽을 따라 짧은 선을 무작위 굵기·투명도로 긋는다.

실행 중 비용은 텍스처를 그리는 비용뿐이다. 화면 전체에 실시간 필터를 거는 것은 금지한다.

캔버스 한도: WebKit iOS는 캔버스 1장당 8192×8192 화소(면적 기준)까지다. 텍스처는 2048 px 이하로 나눈다. [원문] https://raw.githubusercontent.com/WebKit/WebKit/safari-7626-branch/Source/WebCore/html/CanvasBase.cpp

---

## 4. PWA 설치·저장

### 4.1 설치 동작 (2026-12 기준)

현재 버전: iOS Safari 27.3(2026-12-14), Chrome 159(2026-12-08). [원문] BCD

| 플랫폼 | 동작 |
|---|---|
| iPhone·iPad | iOS 26부터 홈 화면에 추가한 사이트는 기본으로 웹앱으로 열린다. 추가 창에 "웹 앱으로 열기" 스위치가 있고 끄면 북마크가 된다. [검색] https://webkit.org/blog/17333/webkit-features-in-safari-26-0/ · https://support.apple.com/guide/ipad/open-as-web-app-ipad8f1f7a29/ipados |
| iOS 설치 버튼 | **불가능.** `beforeinstallprompt`, `navigator.install()` 모두 미지원. 그림 안내가 필요하다. [원문] BCD |
| iOS 경로 | 공유 → (더 보기) → 홈 화면에 추가 → "웹 앱으로 열기" 켜기 → 추가. 메뉴 배치는 기기와 탭 설정마다 다르다. [검색] 위 Apple 문서 |
| Android Chrome | 158부터 `navigator.install()` 지원, 이전 버전은 `beforeinstallprompt`. 삼성 인터넷은 `beforeinstallprompt`만. [원문] BCD |
| Android 기타 | WebAPK(진짜 앱처럼 설치)는 Chrome(GMS 기기)과 삼성 인터넷(삼성 기기)만. [원문] MDN 원본 https://github.com/mdn/content/blob/main/files/en-us/web/progressive_web_apps/guides/making_pwas_installable/index.md |
| 데스크톱 | Chromium 계열 설치 가능. macOS Safari 17 이상은 Dock에 추가. Firefox는 매니페스트 기반 설치 미지원. [원문] 같은 문서 |
| 매니페스트 | Chromium 필수: name, 192·512 px 아이콘, start_url, display. 서비스 워커는 설치 조건이 아니지만 오프라인 실행에 필요. [원문] 같은 문서 |
| 화면 방향 | iOS는 매니페스트 `orientation`과 `ScreenOrientation.lock` 모두 미지원. **가로·세로를 둘 다 지원**하거나 회전 안내를 띄워야 한다. [원문] BCD |

### 4.2 저장소 비교

| | 용량 | 특징 | 용도 |
|---|---|---|---|
| localStorage | 약 5 MiB | 동기식, 문자열만 | 음량 등 작은 설정, 종료 직전 비상 사본 |
| **IndexedDB** | 원본(origin) 할당량 | 비동기, 트랜잭션, Blob 저장 | **세이브와 사진(기본)** |
| OPFS | 같은 할당량 | 파일. Safari의 `createWritable`은 26부터 | 지금은 불필요 |

- 할당량: Safari 17 이상은 원본당 디스크의 약 60%, 홈 화면 앱도 동일. Chrome도 60%. [원문] MDN https://github.com/mdn/content/blob/main/files/en-us/web/api/storage_api/storage_quotas_and_eviction_criteria/index.md
- 브라우저가 원본을 비울 때는 **IndexedDB·캐시 등 전부를 한꺼번에 지운다.** [원문] 같은 문서. 그래서 같은 기기 안의 백업 슬롯은 파일 손상에는 유효하지만 삭제에는 소용없다. 삭제에 대비하는 것은 기기 밖 파일뿐이다.

### 4.3 Safari의 자동 삭제 정책

**문서상 정책**
- 7일간 사용자 상호작용이 없으면 스크립트가 만든 저장소를 지운다. "브라우저를 사용한 날" 기준이다. [원문] 위 MDN 문서, [검색] https://webkit.org/tracking-prevention/
- **홈 화면 웹앱의 1차 도메인은 이 삭제에서 제외**되고, 데이터는 Safari와 분리된다. [검색] https://webkit.org/tracking-prevention/

**WebKit 소스 확인** [원문]
27.0~27.2는 `safari-7625-branch`, 27.3은 `safari-7626-branch`에 해당한다(BCD의 엔진 버전으로 대조).

| 확인 내용 | 의미 |
|---|---|
| `domainsExemptFromWebsiteDataDeletion()`에 홈 화면 앱 도메인이 포함 | 예외가 27.3 계열에도 유지됨 |
| `persistOrigin()`은 위 예외 목록에 든 도메인에만 `true` 반환 | **홈 화면 앱에서 `persist()`는 승인, 일반 Safari 탭에서는 대체로 거절될 것** |
| 승인된 원본은 할당량 초과 삭제와 시간 기반 삭제에서 제외 | 설치 + `persist()`가 가장 강한 보호 |
| 삭제 기준이 7618 계열은 일괄 7일, **7621 계열부터는 일반 30일**(추적 링크로 들어온 경우 등만 7일) | 공개 문서의 "7일"과 다름. **안전하게 7일로 가정하고 설계** |
| 27.0 계열부터 **180일 시간 기반 삭제** 추가. 추적 방지가 켜져 있으면 비활성, `persist` 승인 원본은 제외 | 설치한 사용자에게는 영향 없음 |

- 소스: https://raw.githubusercontent.com/WebKit/WebKit/safari-7626-branch/Source/WebKit/NetworkProcess/Classifier/ResourceLoadStatisticsStore.cpp · 같은 브랜치의 `NetworkProcess/storage/NetworkStorageManager.cpp`, `UIProcess/WebsiteData/WebsiteDataStore.cpp`
- 관련 버그: https://bugs.webkit.org/show_bug.cgi?id=313865 (2026-05, 시간 기반 삭제 도입) [검색]
- 주의: 공개 소스와 Apple 출하본이 같다는 보장은 없다. 실기기에서 `persist()` 반환값을 확인해야 한다.

**미확인**
- iOS에서 홈 화면 아이콘을 지우면 데이터도 지워지는지. 공식 자료를 찾지 못했다. **지워진다고 가정**한다.
- 과거 홈 화면 앱에서 데이터가 사라졌다는 보고가 있으나(2020~2022년) 현재 재현 여부는 모른다. https://bugs.webkit.org/show_bug.cgi?id=237350 [검색]

**Chrome**: `persist()`는 묻지 않고 자동 판정하며 설치·북마크·참여도·알림 권한을 본다(오래된 자료, 현재 기준값 미확인). [검색] https://web.dev/articles/persistent-storage

### 4.4 저장 손실 방지 설계 [판단]

1. **설치 먼저**: iOS Safari 탭에서는 체험만 하고 "우리 집 만들기"는 홈 화면 앱에서 시작한다. 탭에서 키운 판다는 설치 후 앱에 나타나지 않기 때문이다.
2. 설치 앱을 처음 열 때 `persist()`를 요청하고 결과를 부모 화면에 표시한다.
3. 세이브는 **3세대 순환 슬롯 + 체크섬**. 새 슬롯을 검증한 뒤에만 "현재"로 바꾼다.
4. 저장 시점: 의미 있는 행동 직후, 30초마다, `visibilitychange`로 숨겨질 때.
5. **파일 백업**: 부모 메뉴에서 세이브 1개 파일을 내보내고 가져온다. iOS는 `navigator.share()` 파일 공유(iOS 14+), 데스크톱은 다운로드. 7일마다 부모에게 조용히 권한다.
6. 새 기기 이전도 같은 파일로 한다. 계정이 생기기 전까지의 대체 수단이다.

### 4.5 사진 용량 [실험]

판다 4마리 장면을 1600×1000으로 저장한 크기:

| 형식 | 크기 |
|---|---|
| PNG | 2,710 KB |
| **JPEG 0.85** | **211 KB** |
| JPEG 0.75 | 146 KB |
| WebP 0.8 | 84 KB |

- Safari의 `toBlob`은 **WebP 저장을 지원하지 않는다.** [원문] BCD. 따라서 JPEG로 통일한다.
- 300장이면 약 63 MB. 할당량에는 한참 못 미치지만 백업 파일이 커지므로, 상한 300장과 "앨범에 간직" 표시를 권한다.
- 백업은 상태(수십 KB 예상)와 사진을 따로 내보낼 수 있게 한다.
- **브이로그**는 영상 파일보다 **행동 기록(시드 + 사건 목록)을 저장해 다시 재생**하는 방식을 권한다. 용량이 거의 없다. 영상 내보내기는 `MediaRecorder`(iOS 14+)로 나중에 추가할 수 있다. [원문] BCD

---

## 5. 로컬 우선 세이브 → 계정 동기화

### 5.1 세이브 형식 [판단]

```ts
type Save = {
  schemaVersion: number;   // 마이그레이션 기준
  saveId: string;          // 무작위 UUID, 기기 식별자 아님
  revision: number;        // 저장마다 +1
  baseRevision: number;    // 마지막으로 서버와 맞춘 리비전
  savedAtWall: number;
  careClock: number;       // 게임이 인정한 누적 시간
  state: GameState;
  journal: DomainEvent[];  // 최근 사건만(성장·입양·사진)
};
```

- **스냅샷이 원본, 이벤트 로그는 보조.** 혼자 하는 게임이라 스냅샷이 단순하고 안전하다. 최근 사건은 성장 일기·브이로그·충돌 설명에 쓴다.
- 마이그레이션은 `v1→v2→v3` 순수 함수 사슬로 만들고, 옛 세이브 견본을 테스트에 영구 보관한다. 원본 슬롯은 마이그레이션이 성공할 때까지 지우지 않는다.
- 앱보다 새로운 버전의 세이브는 열지 않고 업데이트를 안내한다.

### 5.2 충돌 해결
- PlayFab의 게임 세이브는 충돌을 감지하면 세이브 전체에 대해 로컬·클라우드 중 하나를 고르게 한다. [검색] https://devdocs.xbox.com/services/playfab/player-progression/game-saves/conflicts
- 권고 [판단]: `baseRevision`이 같으면 자동 반영한다. 갈라졌으면 두 세이브를 "아기 판다 32일째 / 28일째"처럼 그림으로 보여주고 **부모가 고른다**. 고르지 않은 쪽도 백업으로 남긴다. 사진은 합집합으로 합친다.

### 5.3 시계 조작 [판단]
서버가 없으면 기기 시계 조작을 완전히 막을 수 없다. 경쟁이 없는 게임이므로 **막기보다 망가지지 않게** 만든다.
- 시계가 뒤로 가면 경과 시간을 0으로 처리한다.
- 한 번에 인정하는 부재 시간에 상한을 둔다(예: 24시간).
- 성장은 벽시계가 아니라 **돌봄 활동이 있었던 날 수**로 진행한다. 시계를 1년 뒤로 돌려도 하루만 인정된다.
- 오래 비워도 판다가 아프거나 떠나지 않는다.

### 5.4 아동 개인정보

법률 자문이 아니다. 공개·상용 배포 전에 전문가 확인이 필요하다.

**한국**
- 만 14세 미만 아동의 개인정보를 처리하려면 법정대리인 동의를 받고 그 사실을 확인해야 한다(개인정보 보호법 제22조의2). 확인 방법(문자 통지, 카드 정보, 휴대전화 본인인증, 서면, 전자우편, 전화 등)은 시행령 제17조의2에 있다. [검색] https://www.law.go.kr/lsRvsDocListP.do?lsId=011468 · https://itwiki.kr/w/개인정보_보호법_시행령_제17조의2
- **2026-12-24 개인정보보호위원회가 제도개선 방안을 발표했다.** 계약 이행을 근거로 한 수집에도 원칙적으로 법정대리인 동의를 받게 하는 법 개정을 추진한다. 아직 개정 전이다. [검색] https://eiec.kdi.re.kr/policy/materialView.do?num=292026
- 미확인: 기기 안에만 저장할 때의 한국 쪽 공식 해석.

**미국(COPPA)**
- 개정 규칙 준수 기한은 2026-04-22로 이미 지났다. [검색] https://www.federalregister.gov/documents/2025/04/22/2025-05904/childrens-online-privacy-protection-rule
- FTC FAQ: 기기에만 저장되고 전송되지 않는 정보는 앱이 "수집"하는 것이 아니다. 사진 꾸미기 앱이 그 예다. [검색] https://www.ftc.gov/business-guidance/resources/complying-coppa-frequently-asked-questions

**설계 방향**
1. 지금: 서버 전송 0. 분석 도구, 광고, 외부 CDN 글꼴을 쓰지 않는다. 아이 이름은 "사육사 별명"으로만 받아 기기에 둔다.
2. 계정 단계: **부모가 가입하고 아이는 그 아래 별명 프로필**만 가진다. 아이의 이메일·생년월일·실명·얼굴 사진은 받지 않는다. 부모 계정으로 해도 아이의 데이터를 서버에 두면 의무가 사라지지는 않는다.
3. 게임 내 사진은 기본적으로 동기화하지 않고 부모가 켤 때만 올린다.
4. 공유·내보내기·백업·설정은 부모 확인 화면 뒤에 둔다.

---

## 6. 스택

버전은 2026-12-30 npm 레지스트리에서 확인. [원문]

| 층 | 권고 | 이유 |
|---|---|---|
| 빌드 | Vite 8.4 + TypeScript | 정적 출력 |
| 렌더 | PixiJS 8.24 | 1장 |
| UI | React 19.3 (버튼·앨범·상점·부모 메뉴) | 69 KB로 가장 크지만 오프라인 캐시에 한 번만 받음. 코드 에이전트가 다루기 무난 [판단]. 용량이 우선이면 Svelte |
| 게임 핵심 | 프레임워크 없는 순수 TS | 화면 없이 시뮬레이션 테스트 가능 |
| 저장 | IndexedDB + `idb` 8.0 | gzip 1.4 KB |
| PWA | `vite-plugin-pwa` 2.0 | Vite 8 지원 확인 |
| 단위 테스트 | Vitest 5.1 | Vite 8 지원 확인 |
| 시각 검증 | Playwright **1.63.0 고정** | 이 컨테이너에 설치된 브라우저와 맞는 버전. 최신은 1.66.1 |

### 6.1 층 분리

```
core/    욕구·성장·유전·시간·세이브 (DOM·Pixi 의존 금지, 시드 난수)
rig/     자세·IK·스프링·행동 → 관절값
paint/   외형 파라미터 → Canvas2D 텍스처
stage/   Pixi 장면·메시·카메라·사진
ui/      React. core의 읽기 전용 스냅샷을 구독하고 명령만 보냄
platform/ 저장·오디오·설치·공유
```

React는 60 fps 루프에 들어가지 않는다. 초당 몇 번 바뀌는 상태만 구독한다. `@pixi/react`는 쓰지 않는다.

### 6.2 시각 검증
- 캐릭터 시트, 동작별 연속 프레임, 표정표를 자동 촬영해 총괄이 매번 눈으로 본다.
- **이 컨테이너에는 Chromium만 있다.** Safari의 그림·성능·오디오·저장은 여기서 검증할 수 없다. 마일스톤마다 실제 iPad 확인이 필요하다.

### 6.3 오디오
- 사용자의 첫 탭 안에서 `AudioContext`를 만들거나 `resume()`한다. [원문] MDN https://github.com/mdn/content/blob/main/files/en-us/web/api/web_audio_api/best_practices/index.md
- iOS의 Web Audio는 무음 스위치를 따른다. `navigator.audioSession.type = "playback"`(Safari 16.4+)으로 바꿀 수 있다는 보고가 있다. [원문] BCD 지원 버전, [검색] 동작 https://bugs.webkit.org/show_bug.cgi?id=237322
- 권고 [판단]: **무음 스위치를 존중**한다(교실·침실). 모든 정보는 소리 없이도 전달되게 한다. 복귀 시 `interrupted` 상태를 처리한다.
- 진동(`navigator.vibrate`)은 iOS에서 안 된다. [원문] BCD

### 6.4 한글 글꼴

| 글꼴 | 라이선스 | 크기 [실험] |
|---|---|---|
| Jua(주아) | OFL-1.1 | 전체 분할 파일 1.4 MB |
| Gowun Dodum(고운돋움) | OFL-1.1 | 전체 분할 파일 1.8 MB |
| Pretendard(가변) | OFL-1.1 | 분할 3.1 MB / 단일 2.1 MB |

- 제목은 Jua, 본문은 Gowun Dodum 또는 Pretendard 중 하나. 총 2종까지.
- 분할 글꼴은 화면에 나온 글자만 내려받으므로 오프라인에서 빠진 글자가 생긴다. **전부 미리 캐시**하거나, 게임 문구에 쓰인 글자와 이름 입력용 상용 한글만 추린 1개 파일로 만든다.
- 캔버스에 글자를 그리기 전에 `document.fonts.load()`를 기다린다.

### 6.5 배포
- 정적 호스팅이면 충분하다. Cloudflare의 정적 자산 요청은 무료·무제한이다. [검색] https://developers.cloudflare.com/workers/static-assets/billing-and-limitations
- Vercel Hobby는 비상업적 개인 용도로 제한된다. [검색] https://vercel.com/docs/plans/hobby
- **주소를 처음부터 확정한다.** 저장소는 주소(origin)에 묶이므로 나중에 도메인을 바꾸면 모든 아이의 판다가 사라진 것처럼 보인다. 미리보기 주소에서 실제로 키우게 하지 않는다.
- 업데이트는 강제 새로고침하지 않고 다음 실행 때 적용한다.

---

## 7. 권고 스택과 위험 목록

**스택**: Vite 8 + TypeScript / PixiJS v8 메시 + Canvas2D 굽기 / 순수 TS 게임 핵심 / React UI / IndexedDB(`idb`) / `vite-plugin-pwa` / Vitest + Playwright 1.63.0 / 정적 호스팅과 고정 도메인.

| # | 위험 | 가능성·영향 | 완화책 |
|---|---|---|---|
| 1 | **코드로 그린 판다가 "마음이 가지" 않는다** | 높음·치명 | 본 개발 전에 캐릭터 시트 검수 관문. 실제 판다 자료로 비율 교정. 텍스처 교체가 가능한 구조 유지. 3차까지 실패하면 AI 이미지 텍스처로 전환 |
| 2 | iOS 탭에서 키우다 설치하면 판다가 없다 | 높음·큼 | 설치 먼저 흐름, 탭은 체험 모드, 세이브 파일 이전 |
| 3 | 세이브 소실(아이콘 삭제, 데이터 지우기, 기기 교체) | 중간·치명 | `persist()`, 3세대 슬롯, 정기 파일 백업, 이후 부모 계정 동기화 |
| 4 | 실기기 성능·발열 미검증 | 중간·큼 | 첫 마일스톤에서 실제 iPad와 저가 안드로이드로 시험. 배율 상한 2, 30 fps 절전 모드, 화면 밖 판다 정지 |
| 5 | iOS WebGL 컨텍스트 손실(iOS 17·18 보고 있음) https://bugs.webkit.org/show_bug.cgi?id=262628 · https://bugs.webkit.org/show_bug.cgi?id=289601 [검색] | 중간·중간 | 텍스처를 파라미터로 다시 구울 수 있게 유지, 복구 이벤트 처리, 실패 시 렌더러 재생성, 백그라운드 왕복 시험 |
| 6 | Safari와 Chromium의 그림 차이 | 중간·중간 | `ctx.filter`·WebP 저장·화면 방향 잠금에 의존 금지. BCD로 API 점검 |
| 7 | 구르기·나무타기가 정면 리그로 안 된다 | 높음·중간 | 정면·옆·등 3종 자세 세트를 처음부터 계획. 전환은 빠른 동작으로 가림 |
| 8 | 도메인 변경으로 저장소 단절 | 낮음·치명 | 공개 전에 도메인 확정 |
| 9 | 아동 개인정보 규제 강화 | 중간·큼 | 전송 0으로 출발. 계정은 부모 명의, 개정 상황 재확인 후 착수 |
| 10 | 마이그레이션 오류로 세이브 손상 | 중간·치명 | 옛 세이브 견본 테스트, 원본 보존, 실패 시 이전 세대로 복구 |

### 가장 먼저 할 시험
1. 판다 1마리 캐릭터 시트(정면·옆·등, 표정 6종)를 만들어 joy가 고른다.
2. 앉아서 먹기, 구르기, 기어오르기 3동작을 실제 iPad에서 본다.
3. 같은 빌드로 iPad에서 설치 → `persist()` 결과 → 백그라운드 왕복 20회 → 세이브 유지 여부를 확인한다.

### 미확인 목록
- 실기기 성능, 발열, iOS에서의 컨텍스트 복구
- 홈 화면 아이콘 삭제 시 데이터 처리
- Apple 출하본의 자동 삭제 기준(문서 7일, 공개 소스 일반 30일)
- Rive CLI의 리눅스 동작과 RML 리깅 난도, Spine 현재 가격
- PixiJS 실험적 Canvas 렌더러의 메시 지원
- '고양이와 스프'의 실제 엔진·애니메이션 제작 방식(자료를 찾지 못함)
- 기기 내 저장에 대한 한국 개인정보보호위원회의 공식 해석
- 시행령 제17조의2 현행 조문 원문(검색 요약으로만 확인)
