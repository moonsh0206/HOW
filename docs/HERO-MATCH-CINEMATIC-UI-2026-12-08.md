# Hero Match 검사 프레임·궁극기 공개·CTA 개선

작업일: 2026-12-08 KST. 로컬 working tree 기준. 기존 미커밋 작업 보존. Commit/Push/배포/원격 데이터 변경 없음.

## 문제와 설계 판단

기존 공개 모듈은 존재했으나 54명 중 timing을 검토한 아나·겐지·정크랫 3명만 허용했다. 나머지 정상 영상도 null로 반환했다. loadedmetadata 후 start로 시킹하고, end 또는 최대 4.5초/전체 5.5초 타이머가 원본을 잘랐다. 작은 카드 안에서 영상을 제거한 뒤 200ms fade가 실행되어 자연스러운 끝 장면과 암전이 없었다.

현재는 54명 모두 명시적 궁극기 아이콘 지문과 공식 MP4 URL을 연결한다. 영웅 detail.key, 아이콘, 정확한 MP4, HTTPS/CDN 호스트를 모두 확인한다. 배열 위치와 번역된 이름으로 런타임 궁극기를 추정하지 않는다. Wuyang은 Guardian Wave가 아니라 Tidal Blast, Anran은 생존 상태 Vermillion Ascent를 명시적으로 선택했다. Junkrat의 제공처 WebM이 Mei 영상으로 연결되는 오류가 있어 검증되지 않은 포맷 fallback을 하지 않는다.

## 실행과 생명주기

- 기존 HeroDetailService 인스턴스의 24시간 캐시 및 pending Promise를 재사용한다. 앱에서는 확정된 영웅 1명만 상세 조회한다. 54명 검사는 개발 검증에만 실행했다.
- 새 검사 완료 → 기존 분석 → body에 viewport dialog portal → muted/playsinline 원본 0초 재생 → 영상 마지막 약 1.2초부터 점진적 암전 → 실제 ended와 완전 암전 모두 확인 → 검은 오버레이 뒤 결과 DOM 준비 → 오버레이 240ms 해제 → 기존 점수/막대/레이더 모션.
- currentTime을 앱에서 대입하지 않는다. 원본 종료 이전에 영상을 중단하지 않는다. 길이별 임의 3/5초 컷 없음. loading/waiting은 8초 제한으로 결과 fallback한다.
- 로딩 전부터 skip/Escape 사용 가능. 실패/autoplay 거절/탭 숨김/reduced motion/데이터 절약은 안전하게 결과로 이동한다. 공유 링크는 재생하지 않는다.
- fixed 100vh→100svh→100dvh, safe-area skip, focus trap, 배경 inert, body scroll lock/복원. 강제 Fullscreen API 없음. destroy는 두 video(예외 구도 포함), src, 타이머, 리스너, resize, inert, 임시 body 스타일을 정리한다.
- 기본 cover. 애쉬/프레야/루시우/시그마는 세로 크롭이 주요 동작을 제외하므로 세로 종횡비에서만 원본 contain+동일 URL의 흐린 확대 영상. 가로 회전 시 다시 cover. 이 네 경우만 추가 디코더를 사용하며 blur 값은 고정이다.

## 검사 전체 프레임

참고: [OW1 칭찬 카드 화면](https://us.forums.blizzard.com/en/overwatch/t/less-than-4-post-game-cards/125971), [스크린샷 모음](https://us.forums.blizzard.com/en/overwatch/t/share-your-favorite-screenshots-here/227279).

공식 스크린샷을 앱 배경으로 삽입하지 않았다. 전체 검사 shell에 비정사각형 모서리·청록 이중 SVG 경로·상하 장식·움직이는 stroke dash light를 구현했다. frame 형성은 검사 진입 때 한 번, 문항 전환은 기존 body만 110ms out/190ms in으로 교체한다. 모든 답변/키보드 선택은 동일한 650ms 금색 파동을 사용하며 정답이나 점수 의미가 아니다. observer/visibility/reduced motion에서 정지하고 frame/배경 DOM은 16문항 내내 동일하다. 추가 RAF는 선택 반응에만 한 번이며 취소/파괴 시 해제한다.

## 배경 수정 — 최종 사용자 지시 반영

처음 전적 상세 헤더의 hero-banner 이미지를 재사용한 것은 요청한 검색 첫 화면의 배경과 달랐다. 최종 구현에서는 이를 제거했다. 질문과 **결과 전체 섹션**의 .match-content-background가 player.css의 실제 검색 첫 화면 selector와 동일한 선언을 공유한다. 네이비/블루 그라데이션, 비대칭 약한 오렌지·블루 광원, 옅은 사선 HUD 도형이다. 신규 배경 이미지 요청은 0건이다. 검색 페이지 자체의 선언 값과 동작은 유지한다. 시작 화면의 기존 ow2-action 시네마틱 이미지는 변경하지 않는다. 배경은 header/footer 위를 덮는 fixed 이미지가 아니며 section에 한정한다.

## CTA와 폰트

기본 Pretendard Variable 실제 800. 동일 크기 버튼에서 800/900/Gmarket Sans Bold 실제 글꼴을 로드해 비교했다. 800은 무게감을 주면서 900보다 속공간이 덜 뭉치고 기존 HOW UI와 자연스럽다. Gmarket은 더 기하학적이나 다른 UI와 이질적이어서 비교에만 사용했다. 비교 캡처: .artifacts/match-cinematic/after/cta-font-comparison.png.

[공식 Pretendard OFL](https://github.com/orioncactus/pretendard/blob/main/LICENSE), [Gmarket 공식 사용 조건](https://corp.gmarket.com/fonts/) 확인. 수정하지 않은 공식 가변 서브셋 8개/208,136 bytes만 로컬 포함, OFL.txt 동봉. CTA 사용 glyph에만 unicode-range 로딩. 800/900은 같은 가변 자산을 공유하며 가짜 bold를 금지했다. Gmarket TTF는 QA artifact에만 있고 production에는 포함하지 않는다. 일본어는 지원 글리프에 따라 기존 시스템 글꼴로 fallback한다. CTA의 문구/기능/오렌지/화살표/hover/press를 보존한다.

## 영상 출처 및 이용 범위

기존 영웅 상세가 사용하는 공식 Blizzard CDN을 직접 재생한다. 원본 동영상 파일 다운로드·저장·재호스팅·프록시·CORS 우회 없음. 브라우저 스트리밍과 요청받은 QA 스크린샷만 생성했다. 공식 영웅 페이지 및 Spotlight(https://overwatch.blizzard.com/en-us/news/24246206/)를 매핑 근거로 사용했다. Blizzard Video Policy 페이지는 도구에서 본문 접근에 실패했으므로 모든 재배포/상업 이용 권한이 확인되었다고 주장하지 않는다. 이번 작업은 기존 공식 자산의 로컬 프런트엔드 재사용이며 외부 공개는 실행하지 않았다.

## 54명 실제 스트리밍 감사

모두 원본 0초→ended 확인. 길이 3.75~17.82초. 12초 초과: Doctrine 12.45, Illari 17.82, Jetpack Cat 13.98, Juno 12.98, Ramattra 17.05, Wuyang 15.48. 긴 영상도 자연 종료를 보존하고 skip을 제공한다. JSON: docs/qa/hero-match/cinematic-audit.json. 모바일 원본 .3/.7 시점 캡처를 별도로 확인했다. 미제공/재생 실패 0명. 물리적 모바일 Safari/Chrome의 코덱·실제 GPU/배터리는 미검증이다.

| 영웅 | 원본 길이 | 실제 브라우저 | 모바일 정책 | URL |
|---|---:|---|---|---|
| 아나 (ana) | 3.94초 | 재생·자연 종료 | cover | [원본](https://blz-contentstack-assets.akamaized.net/v3/assets/blt2477dcaf4ebd440c/blta81ab58fade9b59b/6339047e8537f87bfbcdc3f8/OVERWATCH_WEBSITE_CHARACTER_CAPTURE_AnaNanoBoost_WEB_16x9_1920x1080p30_H264.mp4) |
| 안란 (anran) | 8.42초 | 재생·자연 종료 | cover | [원본](https://blz-contentstack-assets.akamaized.net/v3/assets/blt2477dcaf4ebd440c/bltb123915a4cddc0cd/69864d9befc72d1cca137602/Anran_VermillionAscent_MP4_GH_01.mp4) |
| 애쉬 (ashe) | 8.90초 | 재생·자연 종료 | 세로 예외: 원본+동일 영상 흐린 배경 | [원본](https://blz-contentstack-assets.akamaized.net/v3/assets/blt2477dcaf4ebd440c/blt92f7f37e3c25be11/633904ba2dc7636608cc711e/OVERWATCH_WEBSITE_CHARACTER_CAPTURE_AsheBOB_WEB_16x9_1920x1080p30_H264.mp4) |
| 바티스트 (baptiste) | 8.93초 | 재생·자연 종료 | cover | [원본](https://blz-contentstack-assets.akamaized.net/v3/assets/blt2477dcaf4ebd440c/bltdf2b82610edff945/633904ee64fe5a7d4481a068/OVERWATCH_WEBSITE_CHARACTER_CAPTURE_BaptisteAmplificationMatrix_WEB_16x9_1920x1080p30_H264.mp4) |
| 바스티온 (bastion) | 11.60초 | 재생·자연 종료 | cover | [원본](https://blz-contentstack-assets.akamaized.net/v3/assets/blt2477dcaf4ebd440c/bltdc21331e66e4ef13/6333a4ee425ea374105b6097/OVERWATCH_WEBSITE_CHARACTER_CAPTURE_BastionConfiguration-Artillery_WEB_16x9_1920x1080p30_H264.mp4) |
| 브리기테 (brigitte) | 3.75초 | 재생·자연 종료 | cover | [원본](https://blz-contentstack-assets.akamaized.net/v3/assets/blt2477dcaf4ebd440c/blte03bc4623339406a/643079a40a35fd6e61e9c39a/Brig_Reworked_Ult.mp4) |
| 캐서디 (cassidy) | 6.50초 | 재생·자연 종료 | cover | [원본](https://blz-contentstack-assets.akamaized.net/v3/assets/blt2477dcaf4ebd440c/blteae98b44ea71a51f/6333c987da1d806602f83e2c/OVERWATCH_WEBSITE_CHARACTER_CAPTURE_CassidyDeadeye_WEB_16x9_1920x1080p30_H264.mp4) |
| D.Mon (dmon) | 10.75초 | 재생·자연 종료 | cover | [원본](https://blz-contentstack-assets.akamaized.net/v3/assets/blt2477dcaf4ebd440c/blt0bba41984e177a1c/6a73e925a7362534d7c8a654/0727_DMON_AbilityVideos_Ultimate1P_100_4K_PRHQ_LIVE_1_MZ.mp4) |
| 독트린 (doctrine) | 12.45초 | 재생·자연 종료 | cover | [원본](https://blz-contentstack-assets.akamaized.net/v3/assets/blt2477dcaf4ebd440c/blt0ae0caabe54e31e0/6abae53232e60238f0c0e040/Ultimate_Deliverance_1P_HealthBarUI_KG_01.mp4) |
| 도미나 (domina) | 8.28초 | 재생·자연 종료 | cover | [원본](https://blz-contentstack-assets.akamaized.net/v3/assets/blt2477dcaf4ebd440c/blt25e0032ef3fc7f35/69864fc3ad4e7e82dabe3ec6/Domina_Panopticon_MP4_GH_01.mp4) |
| 둠피스트 (doomfist) | 11.83초 | 재생·자연 종료 | cover | [원본](https://blz-contentstack-assets.akamaized.net/v3/assets/blt2477dcaf4ebd440c/blt7f3376107d1fd1ba/6333ca4e425ea374105b60ab/OVERWATCH_WEBSITE_CHARACTER_CAPTURE_DoomfistMeteorStrike_WEB_16x9_1920x1080p30_H264.mp4) |
| D.Va (dva) | 6.77초 | 재생·자연 종료 | cover | [원본](https://blz-contentstack-assets.akamaized.net/v3/assets/blt2477dcaf4ebd440c/blt5b59f3a07aa5c7f3/63390518f87c00687e8ef22e/OVERWATCH_WEBSITE_CHARACTER_CAPTURE_DVaSelfDestruct_WEB_16x9_1920x1080p30_H264.mp4) |
| 에코 (echo) | 5.33초 | 재생·자연 종료 | cover | [원본](https://blz-contentstack-assets.akamaized.net/v3/assets/blt2477dcaf4ebd440c/blt4c146a6ef581377c/6339058fed7dcc6a002803b0/OVERWATCH_WEBSITE_CHARACTER_CAPTURE_EchoDuplicate_WEB_16x9_1920x1080p30_H264.mp4) |
| 엠레 (emre) | 6.70초 | 재생·자연 종료 | cover | [원본](https://blz-contentstack-assets.akamaized.net/v3/assets/blt2477dcaf4ebd440c/blt7ffea4e967314acd/6986515cfec92e74d19a7320/EMRE_OverrideProtocol_100_LIVE_BEST_MZ.mp4) |
| 프레야 (freja) | 6.92초 | 재생·자연 종료 | 세로 예외: 원본+동일 영상 흐린 배경 | [원본](https://blz-contentstack-assets.akamaized.net/v3/assets/blt2477dcaf4ebd440c/blt0f46a91401108ecd/67ec70cad23f495772d031d0/0319_FREJA_BolaShot_GH_01.mp4) |
| 겐지 (genji) | 8.30초 | 재생·자연 종료 | cover | [원본](https://blz-contentstack-assets.akamaized.net/v3/assets/blt2477dcaf4ebd440c/blt7f884f211708603c/633905b2e3c2a2741688cbb5/OVERWATCH_WEBSITE_CHARACTER_CAPTURE_GenjiDragonStrike_WEB_16x9_1920x1080p30_H264.mp4) |
| 한조 (hanzo) | 8.53초 | 재생·자연 종료 | cover | [원본](https://blz-contentstack-assets.akamaized.net/v3/assets/blt2477dcaf4ebd440c/blt20f460e62302d659/633905d0ec7e18758be5105a/OVERWATCH_WEBSITE_CHARACTER_CAPTURE_HanzoDragonstrike_WEB_16x9_1920x1080p30_H264.mp4) |
| 해저드 (hazard) | 3.95초 | 재생·자연 종료 | cover | [원본](https://blz-contentstack-assets.akamaized.net/v3/assets/blt2477dcaf4ebd440c/blt33255905ae6d2382/67290f847c61fd20ee46885c/Down_Pour.mp4) |
| 일리아리 (illari) | 17.82초 | 재생·자연 종료 | cover | [원본](https://blz-contentstack-assets.akamaized.net/v3/assets/blt2477dcaf4ebd440c/blt2e88ef5a5bcc627a/64c41d64a73ec54cd6ddc441/OVR17920_Solar_Ult_1p_1.mp4) |
| 제트팩 캣 (jetpack-cat) | 13.98초 | 재생·자연 종료 | cover | [원본](https://blz-contentstack-assets.akamaized.net/v3/assets/blt2477dcaf4ebd440c/blt5d61cf024d5f964a/6986518f4b9b354f354c77bb/JCAT_Pounce_100_4K_PRHQ_LIVE_1_MZ.mp4) |
| 정커퀸 (junker-queen) | 8.77초 | 재생·자연 종료 | cover | [원본](https://blz-contentstack-assets.akamaized.net/v3/assets/blt2477dcaf4ebd440c/bltc5fbe16ef7821f05/6333ca873917977bfd986107/OVERWATCH_WEBSITE_CHARACTER_CAPTURE_JunkerQueenRampage_WEB_16x9_1920x1080p30_H264.mp4) |
| 정크랫 (junkrat) | 6.87초 | 재생·자연 종료 | cover | [원본](https://blz-contentstack-assets.akamaized.net/v3/assets/blt2477dcaf4ebd440c/blt0f774acdda4bf7c4/633905ee7e84e17596f9c8b4/OVERWATCH_WEBSITE_CHARACTER_CAPTURE_JunkratRipTire_WEB_16x9_1920x1080p30_H264.mp4) |
| 주노 (juno) | 12.98초 | 재생·자연 종료 | cover | [원본](https://blz-contentstack-assets.akamaized.net/v3/assets/blt2477dcaf4ebd440c/blt82c2c5bbd8f05398/668d833f2cc7b07365135413/0627_JUNOWeb_Ultimate_1P_GH_01.mp4) |
| 키리코 (kiriko) | 8.97초 | 재생·자연 종료 | cover | [원본](https://blz-contentstack-assets.akamaized.net/v3/assets/blt2477dcaf4ebd440c/bltba2fc92d54a2fe05/6333cab67e84e17596f9c7e4/OVERWATCH_WEBSITE_CHARACTER_CAPTURE_KirikoKitsuneRush_WEB_16x9_1920x1080p30_H264.mp4) |
| 라이프위버 (lifeweaver) | 8.35초 | 재생·자연 종료 | cover | [원본](https://blz-contentstack-assets.akamaized.net/v3/assets/blt2477dcaf4ebd440c/blt8f3b004094dfc211/6413b36e1839f965bff267d6/0224_Lifeweaver-Ability_Ultimate_3P_4K_ZA_02.mp4) |
| 루시우 (lucio) | 7.50초 | 재생·자연 종료 | 세로 예외: 원본+동일 영상 흐린 배경 | [원본](https://blz-contentstack-assets.akamaized.net/v3/assets/blt2477dcaf4ebd440c/blt286461dc60c11e54/6339062d2dc7636608cc712e/OVERWATCH_WEBSITE_CHARACTER_CAPTURE_LucioSoundBarrier_WEB_16x9_1920x1080p30_H264.mp4) |
| 마우가 (mauga) | 10.58초 | 재생·자연 종료 | cover | [원본](https://blz-contentstack-assets.akamaized.net/v3/assets/blt2477dcaf4ebd440c/blt2dce29d3f6483de6/69fe1aecd002eead02eb588f/Cage_Fight_mp4.mp4) |
| 메이 (mei) | 8.00초 | 재생·자연 종료 | cover | [원본](https://blz-contentstack-assets.akamaized.net/v3/assets/blt2477dcaf4ebd440c/blte72ad00ed6a5c44b/63390692da1d806602f83f0a/OVERWATCH_WEBSITE_CHARACTER_CAPTURE_MeiBlizzard_WEB_16x9_1920x1080p30_H264.mp4) |
| 메르시 (mercy) | 9.01초 | 재생·자연 종료 | cover | [원본](https://blz-contentstack-assets.akamaized.net/v3/assets/blt2477dcaf4ebd440c/blt1b7c40dbdd353330/633906b38537f87bfbcdc42c/OVERWATCH_WEBSITE_CHARACTER_CAPTURE_MercyValkyrie_WEB_16x9_1920x1080p30_H264.mp4) |
| 미즈키 (mizuki) | 9.82초 | 재생·자연 종료 | cover | [원본](https://blz-contentstack-assets.akamaized.net/v3/assets/blt2477dcaf4ebd440c/blt51f3ba9a72f9dda6/698651bafec92eda199a732c/Mizuki_KekkaiSanctuary_100_4K_PRHQ_LIVE_1_MZ.mp4) |
| 모이라 (moira) | 8.61초 | 재생·자연 종료 | cover | [원본](https://blz-contentstack-assets.akamaized.net/v3/assets/blt2477dcaf4ebd440c/bltcac610222c1c1c52/6339074d425ea374105b617b/OVERWATCH_WEBSITE_CHARACTER_CAPTURE_MoiraCoalescence_WEB_16x9_1920x1080p30_H264.mp4) |
| 오리사 (orisa) | 5.63초 | 재생·자연 종료 | cover | [원본](https://blz-contentstack-assets.akamaized.net/v3/assets/blt2477dcaf4ebd440c/blt601d18bd37bde4c3/6333cb247e84e17596f9c7e8/OVERWATCH_WEBSITE_CHARACTER_CAPTURE_OrisaTerraSurge_WEB_16x9_1920x1080p30_H264.mp4) |
| 파라 (pharah) | 5.03초 | 재생·자연 종료 | cover | [원본](https://blz-contentstack-assets.akamaized.net/v3/assets/blt2477dcaf4ebd440c/blt079ff627ff7da109/633907a03917977bfd9861db/OVERWATCH_WEBSITE_CHARACTER_CAPTURE_PharahBarrage_WEB_16x9_1920x1080p30_H264.mp4) |
| 라마트라 (ramattra) | 17.05초 | 재생·자연 종료 | cover | [원본](https://blz-contentstack-assets.akamaized.net/v3/assets/blt2477dcaf4ebd440c/blt9314d5fbcb9d7ab8/637da40832db130e11be7e45/1110_009_OVR_Hero-36-Abilities_Ultimate_1P_4K_ZA_02.mp4) |
| 리퍼 (reaper) | 6.00초 | 재생·자연 종료 | cover | [원본](https://blz-contentstack-assets.akamaized.net/v3/assets/blt2477dcaf4ebd440c/blt513d53ac5ecb9b67/6339077ff87c00687e8ef250/OVERWATCH_WEBSITE_CHARACTER_CAPTURE_ReaperDeathBlossom_WEB_16x9_1920x1080p30_H264.mp4) |
| 라인하르트 (reinhardt) | 5.60초 | 재생·자연 종료 | cover | [원본](https://blz-contentstack-assets.akamaized.net/v3/assets/blt2477dcaf4ebd440c/blt15ec31c0fa6f3843/6333cb54da1d806602f83e48/OVERWATCH_WEBSITE_CHARACTER_CAPTURE_ReinhardtEarthshatter_WEB_16x9_1920x1080p30_H264.mp4) |
| 로드호그 (roadhog) | 8.21초 | 재생·자연 종료 | cover | [원본](https://blz-contentstack-assets.akamaized.net/v3/assets/blt2477dcaf4ebd440c/bltc0a4979550855fbe/6594a7fbbb381a639a8a545a/OW2_RoadhogUpdate_HRZ_60_WholeHog.mp4) |
| 시온 (shion) | 11.40초 | 재생·자연 종료 | cover | [원본](https://blz-contentstack-assets.akamaized.net/v3/assets/blt2477dcaf4ebd440c/blt422ebcc3d75d60b0/6a28addea64c7a4ce474dbc1/spree.mp4) |
| 시에라 (sierra) | 5.90초 | 재생·자연 종료 | cover | [원본](https://blz-contentstack-assets.akamaized.net/v3/assets/blt2477dcaf4ebd440c/bltebd3a23f77b73991/69d6dc00d973a1eadd3b4cd7/trailblazer.mp4) |
| 시그마 (sigma) | 8.80초 | 재생·자연 종료 | 세로 예외: 원본+동일 영상 흐린 배경 | [원본](https://blz-contentstack-assets.akamaized.net/v3/assets/blt2477dcaf4ebd440c/blt0b7ebce3a7a4369a/63390878ed7dcc6a002803e0/OVERWATCH_WEBSITE_CHARACTER_CAPTURE_SigmaGravaticFlux_WEB_16x9_1920x1080p30_H264.mp4) |
| 소전 (sojourn) | 8.40초 | 재생·자연 종료 | cover | [원본](https://blz-contentstack-assets.akamaized.net/v3/assets/blt2477dcaf4ebd440c/blt8b22c7e57d716ac9/6333cb8bda1d806602f83e4c/OVERWATCH_WEBSITE_CHARACTER_CAPTURE_SojoiurnOverclock_WEB_16x9_1920x1080p30_H264.mp4) |
| 솔저: 76 (soldier-76) | 7.17초 | 재생·자연 종료 | cover | [원본](https://blz-contentstack-assets.akamaized.net/v3/assets/blt2477dcaf4ebd440c/blt523a030c6808fc57/6339089964fe5a7d4481a0a8/OVERWATCH_WEBSITE_CHARACTER_CAPTURE_Soldier76TacticalVisor_WEB_16x9_1920x1080p30_H264.mp4) |
| 솜브라 (sombra) | 4.07초 | 재생·자연 종료 | cover | [원본](https://blz-contentstack-assets.akamaized.net/v3/assets/blt2477dcaf4ebd440c/blt121cf30640f319f8/6333cbb41a0b5e7d3d1ec4eb/OVERWATCH_WEBSITE_CHARACTER_CAPTURE_SombraEMP_WEB_16x9_1920x1080p30_H264.mp4) |
| 시메트라 (symmetra) | 10.10초 | 재생·자연 종료 | cover | [원본](https://blz-contentstack-assets.akamaized.net/v3/assets/blt2477dcaf4ebd440c/bltb3459557fd7b085f/633908b22dc7636608cc7148/OVERWATCH_WEBSITE_CHARACTER_CAPTURE_SymmetraPhotonBarrier_WEB_16x9_1920x1080p30_H264.mp4) |
| 토르비욘 (torbjorn) | 5.97초 | 재생·자연 종료 | cover | [원본](https://blz-contentstack-assets.akamaized.net/v3/assets/blt2477dcaf4ebd440c/blt2cf65acfe04222e8/633908cd399a07678557c181/OVERWATCH_WEBSITE_CHARACTER_CAPTURE_TorbjornMoltenCore_WEB_16x9_1920x1080p30_H264.mp4) |
| 트레이서 (tracer) | 5.00초 | 재생·자연 종료 | cover | [원본](https://blz-contentstack-assets.akamaized.net/v3/assets/blt2477dcaf4ebd440c/blt9f44ddeeae8e80c8/633908e7b8dbde69f5279944/OVERWATCH_WEBSITE_CHARACTER_CAPTURE_TracerPulseBomb_WEB_16x9_1920x1080p30_H264.mp4) |
| 벤데타 (vendetta) | 7.38초 | 재생·자연 종료 | cover | [원본](https://blz-contentstack-assets.akamaized.net/v3/assets/blt2477dcaf4ebd440c/blt8ddd27898b969746/6930c40b0f2be267edffc4ec/1023_VENDETTA_Web_SunderBlade_GH_01.mp4) |
| 벤처 (venture) | 8.63초 | 재생·자연 종료 | cover | [원본](https://blz-contentstack-assets.akamaized.net/v3/assets/blt2477dcaf4ebd440c/blt873ea303e8626efc/660611072829dde5c2e9cfee/0208_VENTURE_Ult_1P_GH_01.mp4) |
| 위도우메이커 (widowmaker) | 3.92초 | 재생·자연 종료 | cover | [원본](https://blz-contentstack-assets.akamaized.net/v3/assets/blt2477dcaf4ebd440c/blt83a22859723cff1a/633908fd64fe5a7d4481a0be/OVERWATCH_WEBSITE_CHARACTER_CAPTURE_WidowmakerInfraSight_WEB_16x9_1920x1080p30_H264.mp4) |
| 윈스턴 (winston) | 4.97초 | 재생·자연 종료 | cover | [원본](https://blz-contentstack-assets.akamaized.net/v3/assets/blt2477dcaf4ebd440c/blteb7e41ad4b9f58ce/633909161ccd046877c0e52f/OVERWATCH_WEBSITE_CHARACTER_CAPTURE_WinstonPrimalRage_WEB_16x9_1920x1080p30_H264.mp4) |
| 레킹볼 (wrecking-ball) | 8.77초 | 재생·자연 종료 | cover | [원본](https://blz-contentstack-assets.akamaized.net/v3/assets/blt2477dcaf4ebd440c/blt71ae9afb8614b744/63390932ed7dcc6a002803f4/OVERWATCH_WEBSITE_CHARACTER_CAPTURE_WreckingBallMinefield_WEB_16x9_1920x1080p30_H264.mp4) |
| 우양 (wuyang) | 15.48초 | 재생·자연 종료 | cover | [원본](https://blz-contentstack-assets.akamaized.net/v3/assets/blt2477dcaf4ebd440c/blt3f0fbf7682c292e1/689bb33184578d6c72f5f29e/OVR19757_Aqua_Web_Ability_Page_HRZ_60_TidalBlast_MASTER.mp4) |
| 자리야 (zarya) | 5.00초 | 재생·자연 종료 | cover | [원본](https://blz-contentstack-assets.akamaized.net/v3/assets/blt2477dcaf4ebd440c/blt2e87fc7317b756d1/6339094bf87c00687e8ef270/OVERWATCH_WEBSITE_CHARACTER_CAPTURE_ZaryaGravitonSurge_WEB_16x9_1920x1080p30_H264.mp4) |
| 젠야타 (zenyatta) | 5.22초 | 재생·자연 종료 | cover | [원본](https://blz-contentstack-assets.akamaized.net/v3/assets/blt2477dcaf4ebd440c/blt38b590dbe88afd4f/63390961f87c00687e8ef274/OVERWATCH_WEBSITE_CHARACTER_CAPTURE_ZenyattaTranscendence_WEB_16x9_1920x1080p30_H264.mp4) |

## 검증 기록과 제약

API 응답은 보존된 공식 fixture로 재현했으며 영상 CDN 재생은 실제 네트워크다. 서버 POST/국가 통계 저장/원격 수집 실행 없음. 실제 유저 응답/성향 수치/프로필/추천 알고리즘에는 변경하지 않았다. 0123012301230123의 기본 v1.1 엠레 68.4%와 레거시 결과는 회귀 테스트로 유지한다.

검증 산출물은 .artifacts/match-cinematic 아래에 보관한다. 초기 질문/영상 비교에는 직전 작업에 보관된 .artifacts/hero-match-nav/before 및 .artifacts/expand-reveal/after 이미지도 사용했다. 이는 이번 수정 직전의 새 빌드 캡처가 아닌 기존 QA 보관본임을 구분한다. 최종 화면/연속 프레임/정량 타임라인은 after 폴더에 별도 생성한다.

## 이번 요청의 구현 파일

- src/data/heroUltimateReveals.js
- src/services/heroUltimateRevealService.js
- src/views/heroMatchReveal.js
- src/controllers/heroMatchController.js
- src/views/heroMatchQuestionView.js
- src/views/heroMatchFrameMotion.js
- src/views/heroMatchResultView.js (배경 레이어만)
- src/styles/heroMatch.css
- src/styles/player.css (공유 selector; 기존 값 보존)
- src/styles/heroMatchFonts.css
- src/main.js (폰트 CSS import만)
- public/assets/fonts/pretendard/* 및 OFL.txt
- tests/heroMatchCinematic.test.js, tests/expandReveal.test.js, tests/heroMatchNavigation.test.js
- 본 문서 및 docs/qa/hero-match/cinematic-audit.json

기존 dirty 파일 전체를 이번 변경으로 간주하지 않는다. 앞선 알고리즘·전적 검색·공통 펼치기 작업은 그대로 보존했다. Notion 게시, Git commit/push, Pages/Cloudflare 배포와 원격 데이터 변경 없음.

## 최종 검증 결과

- npm test: **559/559 통과**. 최종 배경 및 끝부분 암전 변경 포함.
- npm run build: 성공, 666개 localized 진입점 생성. 기존 500kB 번들 경고는 유지.
- npm run verify:pages: 성공, base=/HOW/, 34 local assets.
- git diff --check: 통과(기존 CRLF 변환 안내는 오류 아님).
- Chrome 실제 브라우저 320/375/390/430/768/1024/1440/1920 × KO/EN/JA 24조합: 가로 넘침 없음, 질문/프레임/배경 DOM 유지, 질문 배경이 실제 검색 페이지 computed background-image와 일치, 터치 버튼 44px 이상. 모바일 가로 844×390 확인.
- 결과 전체 배경 역시 검색 페이지 computed background-image와 일치. 시작 화면의 시네마틱 이미지는 보존.
- 390/1440 실제 16문항 완료: 엠레 68.4%, v1.1 유지, 공식 CDN 원본 재생. 결과 최초 DOM은 검은 opacity=1 및 portal 존재 상태에서만 생성. 오버레이 해제 뒤 기존 점수/막대/레이더 애니메이션 실행.
- 영상 마지막 약 1.2초 이내 timeupdate부터 암전 시작. 390px 실측 첫 암전 currentTime=5.768초(원본 길이 6.700초), 중간 opacity=0.527924, 총 58개의 opacity 값 기록. 갑자기 ended에서 검은 화면으로 바뀌는 경로를 제거했다.
- 프레임 이동 광원 strokeDashoffset은 350ms 간격에서 변화 확인. 첫 선택 금색 파동과 최초 프레임 형성 캡처 보관.
- 4개 wide 예외는 앱의 실제 검사 재개→완료 경로로 재생, 동일 URL 두 media 및 portrait/landscape 전환, 종료 후 video 0개/body 스타일 복원 확인.
- 영상 54/54 실제 ended; 상세 API는 보관 fixture로 검증했으므로 실시간 API 응답 최신성까지 확인했다고 주장하지 않는다. 원격 통계 저장은 실행하지 않았다.
- 결과 수치·알고리즘·프로필·문항·Meta Score·v3 파이프라인 변경 없음.

정량 기록: docs/qa/hero-match/cinematic-ui-checks.json.

### 화면·연속 프레임

- PC 질문: .artifacts/match-cinematic/after/1440-ko-question.png
- 모바일 질문: .artifacts/match-cinematic/after/390-ko-question.png
- PC 결과: .artifacts/match-cinematic/after/1440-result-final.png
- 모바일 결과: .artifacts/match-cinematic/after/390-result-final.png
- 폰트 비교: .artifacts/match-cinematic/after/cta-font-comparison.png
- 최종 전환 연속 프레임: 390/1440-cinematic-*-playing/blackout/result-ready.png 및 각 timeline.json. 같은 폴더에는 이전 QA 시도의 프레임도 있으므로 최종 촬영 시각(2026-12-08 10:08 KST)과 타임라인을 기준으로 구분한다.
- 암전 시작/중간/종료와 최종 결과 캡처를 브라우저에서 실제 확인했다. 물리적 iOS Safari/Android, GPU/배터리 정량 측정 및 공개 배포는 미실행.
