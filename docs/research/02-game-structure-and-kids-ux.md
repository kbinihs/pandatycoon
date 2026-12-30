# 02. 게임 구조와 어린이 UX 조사

- 조사일: 2026-12-30
- 목적: 초등 1~2학년용 판다 돌보기 웹게임의 게임 구조와 상호작용 설계를 정하기 위한 근거 수집

## 0. 이 문서를 읽는 법

### 가장 큰 한계
**원문 전체를 읽은 출처는 없다.** 이 작업 환경에서는 외부 사이트 접속이 막혀 있었다(nngroup.com, unicef.org, apps.apple.com, time.com, dev.to, m.ekn.kr 등 시도한 7개 페이지 모두 실패). 모든 내용은 검색 도구가 돌려준 원문 발췌와 요약에서 확인한 것이다. 발췌와 URL의 연결도 검색 도구의 표시를 따랐으므로 일부는 어긋났을 수 있다. 따라서 아래 인용과 수치는 "발췌로 확인"한 수준이며, 설계를 크게 좌우하는 항목은 원문 확인이 필요하다(8장).

### 근거 수준 표시
| 표시 | 뜻 |
|---|---|
| **[실증]** | 실험·관찰·설문 연구, 메타분석 |
| **[실무]** | 개발자·디자이너 본인의 발언(효과가 측정된 것은 아님) |
| **[지침]** | 기관·플랫폼 가이드라인(NN/g는 사용성 테스트 기반이나 소규모 정성 연구) |
| **[2차]** | 리뷰, 위키, 언론, 블로그 분석 |
| **[추론]** | 이 문서 작성자가 근거에서 끌어낸 설계 판단. 검증 안 됨 |
| **미확인** | 찾았으나 확인하지 못함 |

---

## 1. '고양이와 스프': 무엇이 포근함을 만드는가

### 1.1 확인된 사실

**아트**
- 개발사 설명: "이모티콘처럼 보이기 위해" 명암은 적고, 거의 단색으로 채우고, 외곽선이 있는 만화풍을 택해 **카툰 렌더링**으로 제작했다. [실무] [Unity Square 하이디어 인터뷰](https://unitysquare.co.kr/madewith/game/view?bidx=1&idx=504)
- 대표 김동규의 진단: 성공 요인은 비주얼을 비롯한 **첫인상이 편안했던 것**이며, "편안한 그래픽과 좋은 그래픽은 차이가 있다". 방치형은 화면을 오래 보는 장르라 비주얼이 특히 중요하다. [실무] [인벤 인터뷰](https://www.inven.co.kr/webzine/news/?news=273343)
- 캐릭터는 "너무 사람처럼도, 너무 동물처럼도 보이지 않는 중간쯤". 손으로 물건을 쥐지만 뛸 때는 고양이답게 움직인다. [실무] [인벤](https://www.inven.co.kr/webzine/news/?news=273343)
- 2D인지 3D인지 질문받을 만큼 모호한 그래픽이며, 2D로는 어려운 모션과 앵글이 독특하다는 반응이 있었다. [2차/실무] [인벤](https://www.inven.co.kr/webzine/news/?news=273343)
- 첫 장면만으로 "부드러운 힐링 게임"이라는 인상을 남기는 것이 목표였다. [실무] [Unity Square](https://unitysquare.co.kr/madewith/game/view?bidx=1&idx=504)

**소리와 피드백**
- 양배추 썰기 '사각', 당근 '쿵', 스프 '보글보글' 같은 **의성어가 귀여운 손글씨로 화면에 뜬다**. [실무] [Unity Square](https://unitysquare.co.kr/madewith/game/view?bidx=1&idx=504)
- 한 분석 글은 감각적 즐거움의 원천을 차분한 색, 잔잔한 음악, 자연의 소리로, '내려놓기'의 원천을 극히 단순한 클릭, 순위표 없음, 시간 제한 없음으로 본다. [2차] [Mechanics of Magic](https://mechanicsofmagic.com/2024/04/10/mda-8-kinds-of-fun-ethan-foster/)

**상호작용**
- **터치하면 고양이가 사용자를 쳐다보는 반응, 옷 입은 고양이는 개발자 딸(당시 7세)의 아이디어**였다. [실무] [Unity Square](https://unitysquare.co.kr/madewith/game/view?bidx=1&idx=504)
- 통통한 고양이가 기본이었으나 딸이 날씬한 쪽이 귀엽다고 해 추가했다. [실무] [App Store 스토리](https://apps.apple.com/kr/iphone/story/id1749423834)

**코어 루프**
- 시설을 짓는다 → 고양이가 재료 손질·요리를 한다 → 판매 재화가 쌓인다(부재 중에도) → 수거 → 시설과 고양이를 늘린다. [2차] [나무위키](https://namu.wiki/w/%EA%B3%A0%EC%96%91%EC%9D%B4%EC%99%80%20%EC%8A%A4%ED%94%84)
- 먹이를 주면 호감도 하트가 오른다(최대 10개, 뒤로 갈수록 요구치 상승). [2차] [나무위키](https://namu.wiki/w/%EA%B3%A0%EC%96%91%EC%9D%B4%EC%99%80%20%EC%8A%A4%ED%94%84?uuid=cf3949be-3aa5-45d9-a0aa-c01fc7ff2364)
- 고양이 머리 위에 가끔 카메라 아이콘이 떠서 사진을 찍는다. 옷 입히기, 역할 배정, 낚시가 있다. [2차] [CatSwoppr 리뷰](https://www.catswoppr.io/post/catswoppr-game-review-cats-and-soup)

**약점**
- 반복되는 불만은 광고(부스트마다 광고 시청 권유), 느린 진행, "가끔 들여다보는 것 말고 할 일이 별로 없음". [2차] [CatSwoppr](https://www.catswoppr.io/post/catswoppr-game-review-cats-and-soup), [App Store 리뷰](https://apps.apple.com/us/app/cats-soup-relaxing-cozy-games/id1581431235?see-all=reviews)

### 1.2 포근함의 원리 [추론]
1. **자극을 덜어낸다.** 명암 대비, 채도, 이펙트를 줄이고 실루엣과 외곽선으로 읽히게 한다.
2. **반복되는 작은 동작이 주인공이다.** 젓기, 썰기, 보글거림처럼 리듬 있는 루프를 오래 봐도 질리지 않게 만든다. 우리 게임에서는 대나무 까먹기, 뒹굴기, 하품이 여기에 해당한다.
3. **세계가 나 없이도 굴러간다.** 플레이어는 관리자가 아니라 구경꾼이자 도우미다.
4. **서두를 이유가 없다.** 실패, 순위, 제한 시간이 없다.
5. **건드리면 나를 본다.** 평소에는 자기 일을 하다가 만지면 눈이 마주친다. 이 대비가 관계의 시작점이다.
6. **소리를 눈으로도 보여준다.** 손글씨 의성어는 소리를 끈 상태와 읽기 초보 모두에게 통한다.

### 1.3 미확인
- 정확한 팔레트 값, 선 굵기, 캐릭터 등신비, 배경 레이어 구성: 문서 출처 없음. **스크린샷을 직접 보고 해부해야 한다.**
- "수채화풍"이라는 묘사와 "빗소리" 언급은 검색 요약에서만 봤고 해당 URL을 특정하지 못했다. 개발사 설명(단색 + 외곽선 카툰 렌더링)과도 다르다.
- Spine 사용 여부 등 제작 방식.

---

## 2. 육성·가상펫 게임 구조 비교

루프 칸은 출처의 기능 설명을 30초/5분/주·월 단위로 재배열한 것이다. **시간 구획 자체는 [추론]이다.**

| 게임 | 코어(30초) | 세션(약 5분) | 장기(주/월) | 애착 장치 | 방치하면 | 근거 |
|---|---|---|---|---|---|---|
| **다마고치** | 호출 → 먹이/청소/훈육 | 상태를 정상으로 되돌림 | 돌봄 품질에 따라 성체가 달라짐 | 성장 분기, 죽음 | **병들고 죽음.** 초기 모델은 돌봄 실수가 단계를 넘어 누적 | [2차] [Care 위키](https://tamagotchi.fandom.com/wiki/Care), [Smithsonian](https://www.smithsonianmag.com/innovation/keeping-tamagotchi-alive-180979264/) |
| **Neko Atsume** | 먹이·장난감 놓기, 온 고양이 구경 | 사진 찍고 앱 닫기 | 고양이 도감, 선물 | **고양이가 제 마음대로 오고 감** | 없음 | [2차] [HuffPost](https://www.huffpost.com/archive/au/entry/neko-atsume-app_n_8914196), [HelloGiggles](https://hellogiggles.com/neko-atsume-cats-video-games/) |
| **Nintendogs** | 이름 부르기, 쓰다듬기 | 산책·훈련 | 재주 습득 | 목소리로 부르기, 재주 가르치기 | 죽지 않고, 늙지도 자라지도 않음 | [2차] [Wikipedia](https://en.wikipedia.org/wiki/Nintendogs) |
| **My Talking Tom** | 말하면 따라 함 | 욕구 채우기, 미니게임, 광고 | 레벨, 꾸미기 | 음성 흉내 | 세부 미확인 | [2차] [Screenwise](https://screenwiseapp.com/media/my-talking-tom-game), [Common Sense](https://www.commonsensemedia.org/app-reviews/my-talking-tom-2) |
| **Pou** | 먹이·청소 | 미니게임으로 재미와 코인 | 꾸미기 | 네 가지 상태 | 상태 하락, 아픔(약으로 회복). 죽는지는 미확인 | [2차] [LevelWinner](https://www.levelwinner.com/?p=1800) |
| **동물의 숲** | 이웃과 대화, 채집 | 하루치 할 일 | 계절, 집·마을 성장 | 개별 성격의 이웃, 편지 | 잡초·벌레, 이웃의 서운함 | [2차] [Kill Screen](https://killscreen.com/rip-animal-crossing-weeds) |
| **포켓캠프** | 부탁 들어주기 | 짧고 긴 타이머 병행 | 친밀도, 이벤트 | 동물 초대 | 처벌보다 **타이머와 과금 유혹**이 비판됨 | [2차] [Kotaku](https://kotaku.com/animal-crossing-pocket-camp-is-charming-but-sleazy-1820651797), [Game Developer](https://gamedeveloper.com/business/systems-review---animal-crossing-pocket-camp) |
| **Pokémon Sleep** | 식사 챙기기 | 아침 결과 확인 | 매주 새 잠만보를 키움 | 잠자는 모습 도감 | 결석 처리 방식은 미확인 | [2차] [Bulbapedia](https://bulbapedia.bulbagarden.net/wiki/Pok%C3%A9mon_Sleep) |
| **Pokémon Smile** | 양치하며 캡처 | 한 번의 양치로 끝 | 100종 이상 도감, 모자, 스티커 | 사진 꾸미기 | 미확인 | [2차] [공식 소개](https://sg.portal-pokemon.com/topics/pokemon_smile_1/) |
| **Finch** | 할 일 체크 | 새가 모험을 떠남 | 새의 성장, 옷·가구 | 이름 짓기, 모험 이야기 | **새는 죽지 않음.** 연속 기록 끊김 여부는 출처끼리 엇갈림 | [2차] [Headway](https://makeheadway.com/blog/finch-app-review/), [EasyHabits](https://www.easyhabits.io/blog/easyhabits-vs-finch) |
| **Kinder World** | 물 주기 | 짧은 마음 돌보기 | 식물 수집 | 친절 나누기 | **식물이 절대 죽지 않음.** 안내견이 쉬러 가라고 권함 | [실무] [GamesHub 인터뷰](https://www.gameshub.com/news/features/lumi-interactive-kinder-world-interview-29808/) |
| **Adorable Home** | 고양이 돌봐 하트 얻기 | 가구 놓기 | 집 꾸미기, 앨범 | 파트너, 사진첩 | 처벌 언급 없음. 기다림이 지루하다는 불만 | [2차] [App Store](https://apps.apple.com/us/app/-/id1486637414) |
| **여행 개구리** | 도시락 싸주기 | 편지·사진 확인 | 기념품·사진 수집 | **떠났다가 사진을 보내옴** | 없음 | [2차] [Japan Times](https://www.japantimes.co.jp/news/2018/02/09/business/corporate-business/japanese-26-year-old-doesnt-code-creates-asias-hottest-game-tabi-kaeru/) |
| **Baby Panda Care**(BabyBus) | 먹이·목욕·재우기 | 정해진 돌봄 놀이 | 뚜렷한 장기 구조는 미확인 | 귀여운 아기 판다 | 미확인. 크래시와 과금 불만 | [2차] [App Store](https://apps.apple.com/app/id951391381) |

### 읽어낸 패턴
- **오래 사랑받은 '느린' 게임은 욕구 게이지보다 소식을 준다.** Neko Atsume는 누가 다녀갔는지, 여행 개구리는 어디 갔는지가 다시 여는 이유다. [추론]
- 여행 개구리 디자이너는 "여행 간 소중한 사람이 돌아오기를 기다리는 마음"에서 착안했다. [실무] [Japan Times](https://www.japantimes.co.jp/news/2018/02/09/business/corporate-business/japanese-26-year-old-doesnt-code-creates-asias-hottest-game-tabi-kaeru/)
- Neko Atsume 개발자는 시간이나 에너지를 많이 쓰지 않아도 되고 열성 게이머일 필요가 없도록 설계했다고 말한다. [실무] [CNN](https://www.cnn.com/2015/07/03/asia/neko-atsume-japan-cat-game/index.html)
- **방치 처벌은 양날의 검이다.** 잡초가 용서받는 느낌을 준다는 평도 있지만, 같은 글이 대다수 플레이어가 죄책감을 복귀하지 않는 이유로 든다고 적는다. 측정된 연구는 아니다. [2차] [Kill Screen](https://killscreen.com/rip-animal-crossing-weeds)
- **시장의 빈자리:** 검색 범위에서는 아기용 판다 돌봄 앱(BabyBus류)만 나왔고, 초등 저학년이 몇 달간 관계를 쌓는 판다 게임이나 에버랜드 공식 판다 육성 게임은 찾지 못했다. 스토어 직접 검색은 하지 못했으므로 '없다'고 단정할 수 없다. 미확인.

---

## 3. 정이 들게 만드는 설계 원리

### 3.1 생김새: 아기 도식(baby schema)
- 둥근 얼굴, 넓은 이마, 큰 눈, 작은 코와 입으로 조작한 아기 얼굴은 더 귀엽게 평가되고 **돌보고 싶은 동기도 높였다**(대학생 대상). [실증] [Glocker 2009](https://repository.upenn.edu/cog_neuro_pubs/11)
- 3~6세 어린이도 사람·개·고양이 얼굴 모두에서 같은 효과를 보였고 시선도 끌렸다. [실증] [Borgi 2014](https://www.frontiersin.org/journals/psychology/articles/10.3389/fpsyg.2014.00411/full)
- 곡선 물체가 각진 물체보다 선호된다(짧게 노출한 화면 이미지 실험). [실증] [Bar & Neta 2006](https://experts.nebraska.edu/en/publications/humans-prefer-curved-visual-objects)
- **한계:** 이 연구들은 첫눈의 귀여움을 다룬다. 몇 주 뒤의 애착을 보장하지 않는다. [추론]

### 3.2 돌봄 행동이 관계를 만든다
- 캐릭터 장난감을 **돌보는 놀이를 더 많이 한** 유아가 이후 그 캐릭터에게서 더 잘 배웠다. [실증, 유아 대상] [Gola 외 2013](https://doi.org/10.1080/15213269.2013.783774)
- 어린이가 캐릭터와 맺는 관계의 요소는 애착·우정, **"배고프고 졸린 존재라는 믿음"(humanlike needs)**, 사회적 현실감이다. [실증] [Richards & Calvert 계열 연구 1](https://informahealthcare.com/doi/abs/10.1080/17482798.2017.1304969), [2](https://informahealthcare.com/doi/full/10.1080/17482798.2014.890948)
- 닌텐독스를 3주간 한 7~9세 20명은 공감 점수가 올랐고, 가상 강아지와 정이 들어 진짜 동물처럼 대했다. 표본이 작고 대조군 여부는 미확인. [실증, 약함] [Tsai & Kaufman 2009](https://www.researchgate.net/publication/228956278_The_Socioemotional_Effects_of_a_Computer-Simulated_Animal_on_Children's_Empathy_and_Humane_Attitudes)
- 9~11세 51명 연구에서도 돌봄 행동 횟수와 동물에 대한 태도, 가상펫 애착과 공감이 함께 높았다. 상관관계이며 인과가 아니다. [실증] [Tsai & Kaufman 2014](https://eric.ed.gov/?id=EJ1076473)
- 노력을 들인 것을 더 아끼지만(IKEA 효과), **완성에 성공했을 때만** 그렇다. 실패하거나 부서지면 효과가 사라진다. 성인·물건 대상이라 캐릭터에 적용하는 것은 유추다. [실증] [Norton 외 2012](https://papers.ssrn.com/abstract=1777100)
- 가상펫의 동반감은 실제 개·고양이보다 유의하게 낮다. 기대치를 과장하지 말 것. [실증] [Chesney & Lawson](https://benjamins.com/catalog/is.8.2.09che)

### 3.3 이름 짓기
- 제품에 **직접** 이름을 지은 사람이 주어진 이름이나 이름 없음보다 강한 소유감을 보였다. 성인·제품 대상. [실증] [Stoner 외 2018](https://dx.doi.org/10.1002/jcpy.1005)
- 서비스 로봇에서는 이름 짓기가 소유감을 안정적으로 만들지 못했다는 후속 결과도 있다. [2차 요약] [scite](https://scite.ai/reports/the-name-game-how-naming-EWK3AXP)
- 어린이와 캐릭터를 대상으로 한 이름 짓기 효과 연구는 찾지 못했다. 미확인.

### 3.4 자율성: 말을 다 듣지 않는 것
- 우에다 후미토(더 라스트 가디언): 부르면 즉시 오게 만들 수도 있었지만, 그러면 **독립된 생명처럼 보이지 않는다**. 반대로 너무 늦으면 플레이어가 스트레스를 받는다. 둘 사이의 조율이 가장 어려운 과제 중 하나였다. [실무] [Attack of the Fanboy](https://attackofthefanboy.com/articles/last-guardians-diablo-inspiration-trico-feathers-fumito-ueda-interview/)
- 그는 일부러 귀엽게 만들기를 피하고 실제 동물 같은 행동에 집중했다. [실무] [TIME](https://time.com/4371285/last-guardian-preview)
- 반대 증거: 트리코가 답답했다는 플레이어도 많다. [2차] [GamesRadar](https://gamesradar.com/the-last-guardians-divisive-design-is-precisely-what-makes-it-team-icos-best-work-to-date)
- 페이블 2의 개: 플레이어가 직접 조종할 수 없고, 직접 공격 명령을 넣었더니 로봇 개처럼 느껴졌다고 한다. [실무] [MCV](https://mcvuk.com/development-news/gdc-molyneuxas-got-a-new-best-friend/)
- 스스로 움직이는 로봇 개를 본 어린이는 조종되는 로봇 개를 본 어린이보다 "로봇이 속상해할 수 있다"처럼 **감정을 더 많이 부여했다**(Chernyak & Gary 2016). 5~7세에서 나타나고 3~5세에서는 뚜렷하지 않았다는 인용이 있으나 정확한 연령대는 미확인. 다른 논문에 인용된 내용으로만 확인했다. [실증, 간접 확인] [인용한 논문 모음: Frontiers 2022](https://www.frontiersin.org/journals/psychology/articles/10.3389/fpsyg.2022.1102370/full)

### 3.5 반응의 수반성(내 행동에 맞춰 반응하는 것): 근거가 엇갈린다
- 3~5세가 로봇 동물과 놀았을 때, 반응하는 로봇과 반응하지 않는 로봇의 차이는 '살아 있다'는 믿음에 **그다지 크지 않은 영향**만 줬다. [실증] [Okita & Schwartz 2006](https://aaalab.stanford.edu/assets/papers/2006/Children_and_robots.pdf)
- 3~5세 120명 연구에서는 생명성을 판단할 때 4세는 움직임이, 5세는 **심리적 수반성(감정이 있는 듯한 반응)**이 중요했다. [실증] [Kim 외 2019, PLOS ONE](https://journals.plos.org/plosone/article?id=10.1371%2Fjournal.pone.0216869)
- 해석: "누르면 반응한다"만으로는 부족하다. **감정이 있는 존재의 반응**으로 읽혀야 한다. [추론]
- 주의: '살아 있다고 믿는 것'과 '정이 드는 것'은 다른 지표다.

### 3.6 몇 달 가는 관계: 신기함은 사라진다
- 어린이-로봇 연구에서 신기함이 가시면 참여가 줄고 지루함이 늘었다. **개인화만으로는 장기 참여에 충분하지 않다**는 검토가 있다. [개념적 문헌 검토] [arXiv 2404.13432](https://arxiv.org/pdf/2404.13432)
- 4주 가정 배치 연구에서도 부모들이 신기함 감소를 보고했다. [실증, 14가구] [IDC 2022](https://dl.acm.org/doi/fullHtml/10.1145/3501712.3529747)
- 20회기 동안 참여가 줄지 않은 사례는 놀이 다양성과 개인화를 함께 썼다(자폐 아동 6명). [실증] [Robotics 2020](https://www.mdpi.com/2218-6581/9/4/79)
- 해석: 새 행동, 새 성장 단계, 새 사건이 계속 공급되는 구조가 필요하다. [추론]

### 3.7 움직임과 개체 차이
- 닌텐독스+캣츠 팀은 개와 고양이의 **기본 움직임이 근본적으로 다르다**는 것을 깨닫고 방 구조(높은 곳, 캣타워)까지 바꿨다. [실무] [Iwata Asks 2](https://www.nintendo.co.uk/Iwata-Asks/Iwata-Asks-Nintendo-3DS/Vol-4-nintendogs-cats/2-Adding-Kittens-Doubled-the-Work/2-Adding-Kittens-Doubled-the-Work-204778.html)
- 같은 작품에서 눈을 텍스처가 아닌 실제 안구로 바꾸자 눈 움직임과 표정이 눈에 띄게 달라졌다고 한다. [실무] [Iwata Asks 1](https://iwataasks.nintendo.com/interviews/3ds/how-nintendo-3ds-made/3/0/)
- 시사점: 귀여운 얼굴에 사람 같은 동작을 붙이지 말고, **판다의 습성에서 출발해 공간과 소품을 설계**한다. 눈과 시선에 제작비를 먼저 쓴다. [추론]

### 3.8 이별과 상실
- 가상펫 문헌 검토는 게임들이 탄생과 죽음을 위생적으로 처리하며, 돌봄에 들인 투자가 사랑의 감각을 만들고 그것이 **상업적으로 이용된다**고 지적한다. [실증 문헌 검토] [Dodd 외 2025](https://www.sciencedirect.com/science/article/pii/S1875952125000382)
- 다마고치 관련 자살 이야기는 출처 없는 소문이다. 인용하지 말 것.
- 어린이의 가상펫 죽음·방치 스트레스를 측정한 통제 연구는 찾지 못했다. 미확인.

---

## 4. 6~8세 어린이 UX

### 4.1 조작
| 항목 | 내용 | 근거 |
|---|---|---|
| 타깃 크기 | 어린아이용 최소 **2cm × 2cm**(성인 권장 1cm × 1cm의 4배 면적) | [지침] [NN/g](https://www.nngroup.com/articles/children-ux-physical-development/) |
| 플랫폼 최소치 | iOS 버튼 44×44pt. 일반 기준이며 어린이용이 아니다 | [지침] [Apple](https://developer.apple.com/design/human-interface-guidelines/designing-for-games.md) |
| 터치 제스처 | 9세 미만은 **탭, 스와이프, 드래그** 중심 | [지침] [NN/g](https://www.nngroup.com/articles/children-ux-physical-development/) |
| 마우스 | 6~8세는 클릭과 간단한 키보드까지. **마우스·트랙패드 드래그와 스크롤은 9세 이후** | [지침] [NN/g](https://www.nngroup.com/articles/children-ux-physical-development/) |
| 같은 목적, 두 조작 | 드래그로 옮기기와 탭으로 옮기기를 둘 다 허용 | [지침] [NN/g](https://www.nngroup.com/articles/children-ux-physical-development/) |
| 성공률(3~6세) | 탭 98.7%, 한 손가락 드래그 92.0%, 더블탭 82.8%, 두 손가락 드래그 53.7%. 1차 검색 발췌에서만 확인, 재검색으로 재확인 못함 | [실증] [Vatavu 2015](https://mintviz.usv.ro/publications/ijhcs2015.pdf) |
| 피할 제스처 | 핀치, 기울이기, 흔들기, 멀티터치, 더블탭이 가장 비직관적(미취학 대상) | [지침] [Sesame Workshop 2012](https://joanganzcooneycenter.org/wp-content/uploads/2020/02/SesameWorkshop-2012.pdf) |
| 길게 누르기 | 얼마나 눌러야 하는지 모르는 경우가 많아 보조 장치가 필요(미취학 대상) | [2차] [CEUR 검토](https://ceur-ws.org/Vol-1394/paper_6.pdf) |
| 긴 드래그 | 손가락을 계속 붙이고 있기 어렵다. **중간에 떼도 이어지게** | [지침] [Sesame](https://joanganzcooneycenter.org/wp-content/uploads/2020/02/SesameWorkshop-2012.pdf) |
| 화면 아래쪽 | 손바닥이 닿아 오작동하므로 아이콘을 두지 말 것(태블릿 가로) | [지침] [Sesame](https://joanganzcooneycenter.org/wp-content/uploads/2020/02/SesameWorkshop-2012.pdf) |

6~8세만 따로 측정한 제스처 성공률은 찾지 못했다. 위 수치의 다수는 더 어린 아이 기준이므로 우리 대상에게는 보수적인 값이다.

### 4.2 읽기와 안내
- 6세는 **움직이는 시각적 안내**를 쉽게 이해했고, 안내가 없는 게임에서는 혼란을 겪었다. 긴 설명 문단은 건너뛴다. [지침] [NN/g 인지](https://www.nngroup.com/articles/kids-cognition/)
- 엇갈리는 견해: Gelman은 6~8세가 화면의 모든 글을 **읽으려 하고** 규칙을 알고 제대로 하고 싶어 한다고 본다. [실무] [UXpod 인터뷰](https://uxpod.com/episodes/design-for-kids-an-interview-with-debra-levin-gelman.html) 두 견해를 합치면 '아주 짧은 글 + 시범 동작'이 안전하다. [추론]
- 이 나이는 "아기 같다"는 느낌을 싫어하고 레벨이 오르는 것을 중요하게 여긴다. [실무] [UXpod](https://uxpod.com/episodes/design-for-kids-an-interview-with-debra-levin-gelman.html)
- 지시를 글자 그대로 받아들이기 쉽다. [지침] [NN/g](https://www.nngroup.com/articles/kids-cognition/)
- 글자만 있는 버튼을 피하고 소리·그림·글을 함께 쓴다. 틀렸을 때는 글보다 화살표나 강조 표시로 돕는다. [지침] [Google Building for kids](https://developers.google.com/building-for-kids/designing-engaging-apps)
- **소리만으로 하는 안내는 자주 무시되므로** 시각과 짝지어야 한다. [지침] [Sesame](https://joanganzcooneycenter.org/wp-content/uploads/2020/02/SesameWorkshop-2012.pdf)
- 한국 초1은 학교에서 한글을 배우는 중이며, 1학년 1학기에는 무리한 받아쓰기와 일기 쓰기를 지양하도록 안내한다. [지침, 교육청 자료] [경기도교육청](https://www.goe.go.kr/resource/goe/na/bbs_2638/2025/05/fcac4b96-e1ce-4ca6-adb2-fc12d83c16c1.pdf) 읽기 능력의 학년별 분포 수치는 미확인.

### 4.3 실패 없는 설계와 자율성
- Toca Boca: 승패, 시간제한, 코인, 레벨이 없는 '디지털 장난감'. [2차/실무] [Small for Big](http://smallforbig.com/2015/07/toca-boca-life-interview.html), [Jeffery 인터뷰](https://funambulism.com/2014/02/28/interview-with-bjorn-jeffrey-ceo-of-toca-boca/)
- 글을 줄이고 몸짓·기호·애니메이션으로 이끈다. [실무] [Cooney Center](https://joanganzcooneycenter.org/2014/03/21/bjorn-jeffrey-on-why-toca-boca-wont-be-selling-to-schools/) 제작 초기부터 끝까지 아이들과 시험한다. [실무] [App Fairy 녹취](https://joanganzcooneycenter.org/2018/09/14/podcast-transcript-the-app-fairy-talks-to-toca-boca/)
- UNICEF RITEC-8: 안전, 다양성·포용, **유능감, 자율성**, 정체성, **관계**, 창의성, **감정**. 주로 8~12세 787명, 18개국의 참여로 만들었고 체크리스트가 아니다. [지침/실증] [RITEC](https://www.unicef.org/childrightsandbusiness/workstreams/responsible-technology/online-gaming/ritec-design-toolbox)
- 꾸미기 기능이 기분 조절, 휴식, 활력 회복에 도움이 됐다. [실증] [RITEC 2단계 보고서](https://www.unicef.org/innocenti/media/8056/file/UNICEF-Innocenti-RITEC-P2-report-2024.pdf)

### 4.4 보상
- 메타분석 128건: **흥미로운 활동에 '미리 예고된 물질적 보상'을 걸면 내적 동기가 떨어지며**, 대학생보다 어린이에게 더 해로운 경향이 있다. 뜻밖의 보상은 그렇지 않았고, 말로 하는 칭찬의 이득은 어린이에게서 더 작았다. [실증] [Deci 외 1999](https://pubmed.ncbi.nlm.nih.gov/10589297/)
- 반론: Cameron & Pierce(1994)는 효과가 미미하다고 봤고 논쟁이 이어졌다. [실증] [Deci 외 2001 및 논쟁](https://journals.sagepub.com/doi/10.3102/00346543071001001)

### 4.5 건강한 끝맺음
- 가정 연구(유아·미취학): 화면을 끌 때 부정적 반응은 22%였다. **"2분 남았어" 예고는 오히려 더 속상하게 했고**, 자연스러운 끝 지점과 일상 루틴은 도움이 됐다. 부모가 끌 때보다 기기가 스스로 끝날 때 덜 속상해했다. [실증] [UW News](https://www.washington.edu/news/2016/05/05/two-minute-warnings-make-kids-screen-time-tantrums-worse/)
- 자동 재생은 아이의 자율성과 자기조절을 줄이고 시청 시간을 늘렸다. 그런데 **강제 잠금은 시청 시간도 부모 개입도 줄이지 못했다**. [실증] [Coco's Videos, CHI 2018](https://dl.acm.org/doi/10.1145/3173574.3173828)
- 놀이 계획을 미리 세운 미취학 아이는 93%의 경우 개입 없이 다음 활동으로 넘어갔다(11쌍, 실험실). [실증, 소규모] [Plan & Play](https://faculty.washington.edu/alexisr/PlanAndPlay.pdf)
- 미국소아과학회 2026년 1월 성명은 분 단위 제한보다 콘텐츠의 질, 맥락, 가족 대화를 강조한다. [지침] [AAP](https://publications.aap.org/pediatrics/article/157/2/e2025075320/206129/Digital-Ecosystems-Children-and-Adolescents-Policy)
- 6~8세의 적정 또는 평균 세션 길이를 다룬 믿을 만한 자료는 없었다. 업계 블로그 수치는 서로 어긋난다. 미확인.

### 4.6 다크패턴
- 3~5세 160명이 쓰는 앱을 조사했더니, 앱의 **24.8%(33개)가 캐릭터를 이용해 더 놀도록 압박**했다(수치심, 놀림, 조종 포함). 플레이를 늘리는 가짜 시간 압박은 17.3%, 미끼 보상은 45.1%였다. 조종 설계가 전혀 없는 앱은 약 20%뿐이었다. [실증] [Radesky 2022](https://pmc.ncbi.nlm.nih.gov/articles/PMC9206186/)
- 교육 앱 연구는 연속 기록 압박과 **의인화된 죄책감**을 이탈 방해 패턴으로 분류한다. 아이들은 알림을 캐릭터가 "아직 알고, 아직 신경 쓰는" 것으로 읽었다. [실증] [The Evil Bird, ACM](https://dl.acm.org/doi/10.1145/3773077.3806127) (한 번의 검색 발췌로만 확인, 대상 연령·표본 미확인)
- **우리 게임에 중요한 이유:** 애착이 강할수록 "판다가 슬퍼해요"는 강력한 조종 도구가 된다. 애착 설계에 성공할수록 이 선을 더 엄격히 지켜야 한다. [추론]
- 영국 ICO 아동 코드: 쉬는 행동을 돕고, **중간에 멈추고 저장하는 기능**을 예로 든다. [지침] [ICO 코드](https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/childrens-information/childrens-code-guidance-and-resources/age-appropriate-design-a-code-of-practice-for-online-services/code-standards/)
- 애플 키즈 카테고리(6~8세 구간 있음): 구매와 외부 링크는 보호자 확인(parental gate) 뒤에만 둔다. [지침] [Apple Kids](https://developer.apple.com/kids/)
- 국내법: 만 14세 미만의 개인정보를 처리하려면 법정대리인 동의와 그 확인이 필요하다(개인정보 보호법 제22조의2). 2026-12-24에 제도 개선안이 발표됐으므로 계정 기능 전에 최신 내용을 확인해야 한다. [법령 2차] [찾기쉬운 생활법령](https://www.easylaw.go.kr/CSA/template/hwp/csm/659/2-1-1-11/parsed/content.view.html), [KDI 정책자료](https://eiec.kdi.re.kr/policy/materialView.do?num=292026&topic=L)

---

## 5. '타이쿤' 층

### 5.1 1~2학년이 다룰 수 있는 돈과 수
- 약 5세는 "아무 동전으로 아무거나 산다", **약 6세는 "값과 딱 맞아야 한다"**, 그다음이 더 큰 돈을 내도 된다는 이해이며, 올바른 이해는 7~10세에 나타난다(3~8세 80명, 1981년 연구). [실증, 오래됨] [Berti & Bombi](https://www.academia.edu/13975144/The_Development_of_the_Concept_of_Money_and_Its_Value_A_Longitudinal_Study)
- 거스름돈은 약 7세부터 이해하기 시작한다. [2차 검토] [Whitebread 2013](https://altorwealth.com/wp-content/uploads/2024/04/the-money-advice-service-habit-formation-and-learning-in-young-children-may2013.pdf)
- 돈과 일의 연결은 약 7세부터 이해한다. [2차 검토] [Blackwell](https://www.blackwellpublishing.com/content/bpl_images/Content_Store/WWW_Content/9780631217527/025.pdf)
- 이윤 개념의 발달 시기는 자료를 찾지 못했다. 미확인.
- 2022 개정 교육과정 1~2학년군: 0~100의 수에서 시작해 네 자리 이하의 수, **두 자리 수 범위의 덧셈·뺄셈**, 한 자리 수의 곱셈. [2차 정리] [성취기준 정리](https://lessonflow.page/%EC%84%B1%EC%B7%A8%EA%B8%B0%EC%A4%80/%EC%88%98%ED%95%99/1-2), [opentutorials](https://opentutorials.org/module/4217/25865)

**결론 [추론]:** 화폐는 1종. 값은 1~20 정도의 작은 정수. 잔액은 초반 100 이내. 거스름돈, 비율, 이자, 손익 계산은 넣지 않는다. 숫자와 함께 대나무 개수 같은 **그림으로 수량을 보여준다**.

### 5.2 사진 메카닉 사례
| 사례 | 판정 방식 | 저학년에게 문제 | 바꿀 점 |
|---|---|---|---|
| **New Pokémon Snap** | 포즈, 크기, 방향, 위치, 다른 포켓몬, 배경을 점수화. **별(1~4)은 행동의 희귀도로만 정해져 점수와 별개** [2차] [iMore](https://www.imore.com/new-pokemon-snap-tips-taking-best-pictures), [Game8](https://game8.co/games/New-Pokemon-Snap/archives/328684) | 축이 많고 점수와 별의 관계가 헷갈림 | 점수는 버리고 **"어떤 순간을 담았나"만 남긴다** |
| **TOEM** | 부탁받은 것을 찍어 보여주면 됨. **NPC가 사진 내용에 반응** [실무] [Game Developer Q&A](https://gamedeveloper.com/design/q-a-designing-the-photogenic-vignettes-and-camera-play-in-snap-happy-adventure-i-toem-i-) | 일부 부탁이 수수께끼 같음 [2차] | 사진을 가족 판다나 관람객에게 보여주고 반응을 본다 |
| **Alba** | 60종이 넘는 야생동물을 촬영해 도감을 채움. 실제 동물에 가까운 디자인 [실무/2차] [App Store](https://apps.apple.com/us/iphone/story/id1560870851) | 넓은 공간 탐색 | 판다의 **행동 도감**으로 바꾼다 |
| **일반론** | 사진은 주관적이라 성공을 재기 어렵다. 찍혔나/안 찍혔나의 이분법도 한 방법 [실무] [Game Developer](https://www.gamedeveloper.com/design/the-eye-of-the-beholder-measuring-player-success-in-photography-games) | 채점은 '내 사진'의 기쁨을 깎을 수 있음 [추론] | 모든 사진이 성공. 특별한 순간이면 스티커가 더 붙는다 |

### 5.3 브이로그
- 유튜버 타이쿤류는 주제별 영상 제작 → 구독자·조회수 증가 → 공간 업그레이드가 고리다. [2차] [Pixalate](https://pixalate.com/blog/app-review-series-pewdiepies-tuber-simulator)
- Common Sense Media는 Youtubers Life가 복잡해 아이의 몰입을 유지하기 어렵다고 봤고, Tuber Simulator의 광고와 과금을 경고한다. [2차] [Youtubers Life](https://www.commonsensemedia.org/app-reviews/youtubers-life), [Tuber Simulator](https://www.commonsensemedia.org/app-reviews/pewdiepies-tuber-simulator)
- Gelman(8~12세 대상): 본 사람 수는 보여줘도 되지만 **품질을 평가하게 하지 말 것.** 아이는 '좋아요'가 적으면 자신에 대한 평가로 받아들인다. [실무] [A List Apart](https://alistapart.com/blog/post/designing-social-tools-for-tweens/)

**저학년용 변환안 [추론]:** 찍어 둔 짧은 장면 3개를 고른다 → 순서를 놓는다 → 음악과 스티커를 고른다 → 자동 편집된 20~30초 영상을 **판다 가족과 함께 본다**. 결과는 구독자 수가 아니라 관람객의 그림 편지("하품하는 거 또 보고 싶어요")로 온다. 편지가 다음에 찍을 거리를 자연스럽게 알려준다.

---

## 6. 실제 시간 연동 성장

| 사례 | 속도 | 배울 점 | 근거 |
|---|---|---|---|
| 다마고치 초대 | 아기 단계 약 65분. 이후 일수는 미확인 | **첫 변화가 첫날 안에 온다** | [2차] [Babytchi 위키](https://tamagotchi.fandom.com/wiki/Babytchi) |
| 다마고치 커넥션 20주년판 | 아기 1시간 → 어린이 24시간 → 청소년 72시간 → 성체 7일 | 뒤로 갈수록 간격이 길어짐 | [2차, 팬 가이드] [Gotchi Garden](https://gotchi-garden.blogspot.com/p/connection-20th-anniversary-character.html) |
| 다마고치 평균 수명 | 잘 돌보면 약 12일(모델 불명) | 몇 달짜리 관계가 아님 | [2차] [Smithsonian](https://www.smithsonianmag.com/innovation/keeping-tamagotchi-alive-180979264/) |
| 동물의 숲(뉴 호라이즌스) | 집·가게 같은 큰 변화에 **실제 1~2일.** 짧은 매일 플레이 중심 | "내일이면 완성"이 기분 좋은 끝맺음이 됨 | [실무] [Game Developer가 정리한 인터뷰](https://www.gamedeveloper.com/design/why-nintendo-s-new-i-animal-crossing-i-features-allow-instant-change-in-the-real-time-game) |
| Pokémon Sleep | 매주 새 잠만보 | 한 주 단위의 작은 완결 | [2차] [Serebii](https://serebii.net/pokemonsleep/gameplay.shtml) |

**반례와 주의점**
- 뉴 호라이즌스: 쉬던 플레이어가 "섬이 보고 싶어 한다"는 식의 메일을 받아 죄책감 유도라는 비판을 받았다. [2차] [TheGamer](https://www.thegamer.com/nintendo-animal-crossing-new-horizons-hiatus-guilt-trip-email/)
- 포켓캠프: 겹겹의 타이머와 즉시 완료 결제가 "놀리는 것 같다"는 평. [2차] [Kotaku](https://kotaku.com/animal-crossing-pocket-camp-is-charming-but-sleazy-1820651797)
- Pokémon Sleep: 특정 수면 시간대를 보상하지 않아 무리한 행동을 유도하지 않으려 했다. [실무] [The Pokémon Company](https://corporate.pokemon.co.jp/en/topics/detail/110.html)
- **시간 감각:** 6~7세 이전에는 분·시간·일·주의 순서는 알아도 실제 길이 감각이 크게 어긋난다. '어제'와 '내일'의 어른 같은 이해도 7세 무렵이다. [실증] [BPS 요약](https://bps.org.uk/research-digest/children-use-time-words-seconds-and-hours-long-they-know-what-they-mean), [관련 논문](https://escholarship.org/content/qt4bc8v4n3/qt4bc8v4n3.pdf) → "3일 14시간 남음" 대신 "두 밤 자면"과 그림 달력을 쓴다. [추론]

**저장 관련 기술 위험(장기 육성의 전제)**
- iOS·iPadOS 13.4부터 Safari는 IndexedDB를 포함한 웹 저장 데이터에 **7일 제한**을 둔다. 홈 화면에 추가한 웹앱은 예외라는 자료가 있으나, 삭제됐다는 신고도 있다. [WebKit 209501](https://bugs.webkit.org/show_bug.cgi?id=209501), [web.dev](https://web.dev/articles/storage-for-the-web)
- 홈 화면 앱과 Safari 탭은 저장 공간이 **따로**다. 탭에서 키우다 설치하면 판다가 사라진 것처럼 보일 수 있다. [Apple 포럼](https://developer.apple.com/forums/thread/710157)
- 몇 주 키운 아기 판다가 사라지는 것은 이 게임에서 가장 나쁜 사건이다. 첫 버전부터 백업 수단이 필요하다. [추론]

---

## 7. 이 게임에 대한 권고

아래는 모두 설계 제안([추론])이며 괄호 안이 근거 절이다. **숫자는 시작값이다.** 실제 어린이 플레이로 조정해야 한다.

### 7.1 설계 한 문장
> 판다는 아이를 기다리며 슬퍼하는 존재가 아니라, **자기 삶을 살다가 아이가 오면 반가워하는 존재**다.

이 한 문장이 자율성(3.4), 무처벌(2, 6), 다크패턴 회피(4.6)를 함께 해결한다.

### 7.2 루프 초안

**코어 루프(약 30초): 알아채기 → 해주기 → 기다리기 → 그 아이만의 반응**
1. 판다가 자기 일을 하고 있다(뒹굴기, 대나무 먹기, 낮잠). (1.2, 3.4)
2. 아이가 신호를 **알아챈다**. 게이지가 아니라 몸짓과 그림 말풍선으로 보인다. (3.2 humanlike needs, 4.2)
3. 탭 또는 드래그로 해준다. (4.1)
4. 판다가 **0.5~1.5초** 뜸을 들인 뒤 반응한다. 먼저 귀나 눈이 바로 움직여 '알아들었다'는 신호를 주고, 몸은 천천히 온다. (3.4 우에다의 균형점, 시간값은 추정)
5. 반응은 판다마다 다르고 가끔 예상을 벗어난다(준 사과를 형제에게 뺏김). (3.5, 3.6)

**세션 루프(약 5~10분): 하루의 이야기 한 편**
1. **도착:** 판다가 알아보고 다가온다. "없는 동안 이런 일이 있었어" 사진 1장. (2 여행 개구리)
2. **돌봄 2~3가지:** 그날의 판다 상태에 맞춰 자연스럽게 생긴다.
3. **놀이 1가지:** 공, 미끄럼틀, 나무 타기.
4. **기록:** 사진을 찍거나 브이로그를 한 편 만든다. (5.2, 5.3)
5. **마무리:** 해가 기울고 판다가 하품하고 잠든다. "내일 또 보자"는 화면 위 그림 일기. 더 놀 수 있지만 새 할 일은 생기지 않는다. (4.5 자연스러운 끝 지점, 잠금은 효과 없음)

**장기 루프(주·월): 아이만의 판다 가족사**
- **성장 시계는 달력이 아니라 '돌본 날'로 센다.** 하루 최대 1칸. 며칠 쉬어도 잃는 것이 없고, **중요한 성장 순간을 부재 중에 놓치지 않는다.** 실제 시계는 낮·밤과 계절 분위기에만 쓴다. (6)
- 아기 판다 성장 단계 시작값: 돌본 날 **1 → 3 → 7 → 14 → 25 → 40일째**에 눈에 띄는 변화. 초반은 촘촘하고 뒤로 갈수록 느리다. (6 다마고치 간격 구조)
- 단계 사이에도 **3~4일에 한 번 새 행동**이 나온다(첫 걸음, 첫 대나무, 첫 구르기). 신기함 감소에 대응하는 핵심 장치다. (3.6)
- 성장 앨범, 행동 도감, 관람객 편지, 보금자리 꾸미기. (2, 4.3)
- 다 자란 뒤에도 관계는 계속된다. 갑작스러운 이별은 넣지 않는다. (3.8)

**타이쿤 층: 돌봄의 결과로 정원이 살아난다**
- 화폐 1종. 사진과 브이로그를 본 관람객이 선물로 준다. (5.1)
- **쓰다듬기, 안아주기, 놀아주기 자체에는 돈을 주지 않는다.** 애정에 값이 매겨지면 그 행동이 '일'이 된다. (4.4)
- 쓰는 곳은 판다가 실제로 사용하는 것만(그네, 연못, 새 대나무). 산 물건을 판다가 써보는 장면이 진짜 보상이다. (3.7, 4.4)

### 7.3 애착 장치 우선순위

| 순위 | 장치 | 근거 | 확신 |
|---|---|---|---|
| **1** | **개체별 성격이 움직임으로 드러남**(같은 사과에 넷이 다르게 반응) | 3.4, 3.5, 3.7 | 중 |
| **2** | **눈과 시선.** 만지면 쳐다보고, 손가락을 눈으로 따라옴 | 1.1 딸의 아이디어, 3.7 | 중 |
| **3** | **돌봄이 필요한 존재로 보이는 몸짓**(졸림, 배고픔, 응석) | 3.2 | 중~높음 |
| **4** | **약간의 뜸 들임과 제멋대로인 순간** | 3.4 | 중(실무자 주장 중심) |
| **5** | **함께한 일의 기억.** "처음 대나무 먹은 날" 앨범, 좋아하는 놀이를 먼저 청함 | 2, 3.6 | 중 |
| **6** | **아기 판다 이름을 직접 짓기** | 3.3 | 낮음~중(어른 대상 연구) |
| **7** | **성장의 첫 순간을 함께 목격** | 6, 3.6 | 중 |
| **8** | 가족 간 상호작용(엄마가 아기를 끌어안고, 형제가 장난침) | 직접 근거 없음 | 낮음, 시험 필요 |
| **9** | 아기 도식 비율(큰 머리, 낮고 큰 눈, 짧은 팔다리) | 3.1 | 높음. 단 첫인상 효과 |
| **10** | 옷과 소품 꾸미기 | 1.1, 4.3 | 중 |

9번은 근거가 가장 강하지만 판다가 이미 갖춘 특성이라 **차별점이 되지 않는다.** 제작비는 1~4번에 먼저 쓴다.

### 7.4 반드시 피할 것
1. 판다의 죽음, 병, 가출, 야윔, 성장 퇴행. (2, 3.8)
2. **"왜 이제 왔어", 우는 얼굴, "판다가 기다려요" 알림.** (4.6, 6)
3. 연속 출석 기록, 놓치면 사라지는 한정 보상. (4.6)
4. "3시간 남음" 타이머와 즉시 완료. (6, 4.6)
5. 광고, 결제, 확률형 뽑기. (1.1, 4.6)
6. 놀이 중 "2분 남았어요" 예고나 강제 잠금. 이야기의 끝으로 마무리한다. (4.5)
7. 구독자 수, 좋아요 수, 별점, 사진 점수. (5.2, 5.3)
8. 쓰다듬으면 코인이 나오는 구조. (4.4)
9. 핀치, 더블탭, 두 손가락, 설명 없는 길게 누르기. **마우스 드래그만 되는 조작.** (4.1)
10. 두 줄이 넘는 글 안내, 소리로만 하는 안내, 글자만 있는 버튼. (4.2)
11. 누르면 100% 즉시 같은 반응. (3.4)
12. 화폐 2종 이상, 거스름돈, 퍼센트. (5.1)
13. **브라우저 저장소에만 의존하는 저장.** (6)
14. "아기용"처럼 보이는 과한 말투와 색. 이 나이는 아기 취급을 싫어한다. (4.2)

### 7.5 조작·화면 기준
- 핵심 버튼과 판다 터치 영역은 실제 크기 2cm 이상. 태블릿에서 자로 재서 확인한다. (4.1)
- 드래그로 하는 모든 일은 **탭 두 번**(물건 탭 → 판다 탭)으로도 된다. (4.1)
- 쓰다듬기는 손을 뗐다가 다시 대도 이어진다. (4.1)
- 글은 한 화면에 한 문장, 받침이 적은 쉬운 말. 눌러서 음성으로 들을 수 있게 한다. (4.2, 문장 기준은 추론)
- 언제 꺼도 자동 저장된다. (4.6 ICO)
- 첫 실행 때 홈 화면 설치를 **보호자에게 먼저** 안내하고, 파일이나 코드로 백업·복원할 수 있게 한다. (6)
- 계정 기능을 넣을 때는 보호자 계정 방식으로 하고, 만 14세 미만 동의 요건을 먼저 검토한다. (4.6)

### 7.6 joy와 먼저 시험할 것
개발자의 딸이 낸 두 아이디어가 '고양이와 스프'에 들어갔고, Toca Boca도 처음부터 아이들과 시험한다(1.1, 4.3). 본 제작 전에 다음을 본다.
1. 판다 한 마리의 **쓰다듬기 → 쳐다보기 → 반응** 시제품을 주고 아무 말 없이 지켜본다. 스스로 몇 번 다시 만지는가?
2. 뜸 들임을 0.3초, 1초, 2초로 바꿔 본다. "고장 났어?"라는 말이 나오는 지점이 상한이다.
3. 성격이 다른 두 판다를 보여주고 "얘는 어떤 애야?"라고 묻는다. 움직임만으로 성격을 말할 수 있어야 한다.
4. 잠드는 마무리 장면 뒤에 스스로 내려놓는가?

---

## 8. 미확인·후속 확인 목록

| 항목 | 상태 | 확인 방법 |
|---|---|---|
| 모든 출처의 원문 | 발췌만 확인 | 네트워크 허용 후 원문 열람. 우선순위: NN/g 2건, Radesky 2022, Coco's Videos, Unity Square·인벤 인터뷰 |
| 고양이와 스프의 팔레트·등신비·선 | 미확인 | 스크린샷과 플레이 영상 직접 분석 |
| 6~8세 제스처 성공률, 적정 세션 길이 | 자료 없음 | 직접 플레이 테스트 |
| Vatavu 수치(98.7% 등) | 1차 발췌만, 재확인 실패 | 논문 원문 |
| Tsai & Kaufman 대조군 여부 | 미확인 | 논문 원문 |
| 가상펫 방치·죽음이 어린이에게 주는 영향 | 통제 연구를 찾지 못함 | 무처벌 설계로 위험 자체를 회피 |
| 우에다·닌텐독스의 GDC 강연 | 찾지 못함. 인터뷰로 대체 | GDC Vault |
| 이름 짓기, 가족 상호작용이 어린이 애착에 주는 효과 | 직접 근거 없음 | 플레이 테스트 |
| Pokémon Sleep 결석 처리, 초대 다마고치 단계별 일수 | 미확인 | 공식 도움말, 팬 자료 |
| 경쟁 판다 게임 | 스토어 직접 조사 못함 | 앱스토어·구글플레이 검색 |
| iOS 홈 화면 웹앱의 저장 유지 | 자료 상충 | 실제 iPad·iPhone에서 1주 이상 방치 시험 |
