// LITTLE DAY 여우 주민 '폭시' 대사·조건 데이터 파일
// 나중에 대사나 조건을 고칠 때는 이 파일만 수정하면 됩니다.

export const FOX_NPC_DATA = {
  id: 'fox',
  name: '폭시 (여우 주민)',
  displayName: '폭시',
  species: 'fox',
  dayRole: '여우 주민',
  nightRole: '밤의 모습',
  portrait: '🦊',
  portraitType: 'fox',
  color: '#f6aa6a',
  accentColor: '#ee9552',
  talkable: true,
  questId: 'fox_pink_flower',
  // 기존 호환용 기본 대사
  dialogues: [
    '반가워! 우리 마을은 처음이지? 천천히 둘러보렴.'
  ],

  // 1) 평소 일상 대사 (퀘스트/암시가 없을 때 선택지 없이 랜덤 1개 출력)
  casualLines: {
    day: [
      '북쪽 벚꽃나무 아래에서 바람 쐬고 왔어!\n오늘은 햇살이 딱 산책하기 좋은 온도네.',
      '광장 분수대 물소리가 경쾌하지 않아?\n나는 여기 서서 마을 구경하는 걸 제일 좋아해.',
      '별장은 마음에 들어? 마당 앞 꽃들도 잘 자라고 있더라!\n필요한 게 생기면 언제든 말 걸어 줘.',
      '우체국 옆으로 난 길 따라 걷다 보면 기분이 상쾌해져.\n오늘도 좋은 일만 가득하면 좋겠네!'
    ],
    night: [
      '후훗, 밤산책 나온 거야? 낮이랑은 또 다른 매력이 있지.\n별빛이 꽤 또렷하게 보이는 밤이네.',
      '밤바람이 선선해서 꼬리가 살랑살랑 흔들려.\n이 시간대의 마을은 유난히 아늑해 보여.',
      '가로등 불빛 아래에서는 작은 그림자도 길게 늘어나서 재밌어.\n발밑 조심하면서 천천히 걸어.',
      '밤에도 이렇게 마주치다니 반갑네!\n너무 무리하지 말고 쉬고 싶을 땐 별장으로 돌아가.'
    ]
  },

  // 2) 분홍색 꽃 퀘스트 대화 (진행 전·진행 중·전달 가능 시 관련 선택지 1개 + '다음에 이야기하자.'만 표시)
  questDialogues: {
    notStarted: {
      prompt: '반가워! 오늘 날씨가 참 따뜻해서 산책하기 좋지 않아?\n마침 너한테 작은 부탁이 하나 있는데, 잠깐 들어줄래?',
      choiceText: '무슨 부탁이야? (퀘스트)',
      laterText: '다음에 이야기하자.',
      offerLines: [
        '소중한 친구에게 줄 꽃다발을 만들고 싶은데, 마을 주변에서 분홍색 꽃 3개만 찾아줄 수 있어?',
        '마을 정원 꽃밭과 산책로 주변을 잘 살펴보면 찾을 수 있을 거야.\n다 모아오면 특별한 선물을 줄게!'
      ],
      laterLines: [
        '그래! 언제든 여유가 생기면 다시 말 걸어 줘.'
      ]
    },
    inProgress: {
      prompt: (cur, target) =>
        `분홍색 꽃을 찾고 있구나! (보유 중: ${cur}/${target}개)\n꽃 ${target}개를 모두 모으면 나에게 전달해 줘!`,
      choiceText: '부탁했던 꽃 이야기를 하자',
      laterText: '다음에 이야기하자.',
      statusLines: (cur, target) => [
        `아직 분홍색 꽃이 부족해서 전달할 수 없어! (현재 보유: ${cur}/${target}개)\n마을 정원 꽃밭과 산책로 주변을 살펴보면 금방 찾을 수 있을 거야.`
      ],
      laterLines: [
        '천천히 찾아봐도 괜찮아! 다 모으면 다시 와 줘.'
      ]
    },
    readyToComplete: {
      promptDay: '어! 분홍색 꽃 3개를 모두 모아온 거야?\n지금 나한테 전달해 줄래?',
      promptNight: '어라, 이 밤중에 분홍색 꽃 3개를 다 모아온 거야?\n지금 나한테 전달해 줄래?',
      choiceText: '모은 꽃을 전달할게!',
      laterText: '다음에 이야기하자.',
      deliverPromptDay: ['정말 분홍색 꽃을 다 모아온 거야? 얼른 보여줘!'],
      deliverPromptNight: ['어라, 이 밤중에 분홍색 꽃 3개를 다 모아온 거야? 얼른 보여줘!'],
      shortageLines: (cur, target) => [
        `어라, 가방에 분홍색 꽃이 부족해서 전달할 수 없어! (필요: ${target}개, 보유: ${cur}개)`
      ],
      laterLines: [
        '응, 준비되면 언제든 다시 전해 줘!'
      ]
    }
  },

  // 3) 암시 대사 (꽃 퀘스트 완료 후 일상 대사 대신 딱 1번 출력 + 후속 선택지)
  // 아직 이어질 새 퀘스트는 없으므로 후속 선택지를 누르면 짧은 대사로 마무리됩니다.
  hints: [
    {
      id: 'fox_after_flower_hint',
      requires: 'flower_quest_done',
      lines: [
        '네가 전해 준 분홍색 꽃으로 만든 꽃다발, 친구가 정말 좋아했어!\n아, 그런데 내가 선물한 반짝이는 조개… 가끔 바다 건너 등대 쪽을 바라볼 때 유독 반짝인다는 얘기가 있더라.'
      ],
      choices: [
        { id: 'ask_hint', text: '등대 쪽이랑 무슨 상관이 있어?', next: 'hint_reply' },
        { id: 'later', text: '다음에 이야기하자.', next: 'hint_later' }
      ],
      nodes: {
        hint_reply: {
          lines: [
            '후훗, 나도 옛날 어른들한테 스치듯 들은 이야기라 아직 확실하진 않아.\n조개는 잘 간직해 둬. 나중에 더 알게 되면 제일 먼저 너한테 알려줄게!'
          ],
          next: null,
          questHook: null // 추후 새 퀘스트 연결 자리
        },
        hint_later: {
          lines: [
            '응! 그냥 문득 생각나서 꺼내 본 이야기야.\n선물한 조개는 가방에 소중히 잘 보관해 줘.'
          ],
          next: null
        }
      }
    }
  ],

  // 4) 조건부 이야기 선택지 (기본은 숨김, requires 조건 충족 시에만 표시 — 기존 대사·단서 보존)
  storyChoices: {
    day: [
      {
        id: 'lighthouse',
        requires: 'story_lighthouse_unlocked',
        text: '등대에 무슨 일이 있어?',
        lines: [
          '등대? 낮에는 그냥 바람 잘 부는 언덕 위의 오래된 건물이지.\n그래도 해가 지고 나면 분위기가 완전히 달라진다는 소문이 있어.',
          '진짜 이야기가 궁금하면 밤 8시 이후에 다시 찾아와 봐. 그때는 조금 다르게 대답해 줄지도 몰라.'
        ]
      },
      {
        id: 'island_secret',
        requires: 'story_island_secret_unlocked',
        text: '이 섬에 무슨 비밀이 있는 거야?',
        lines: [
          '후훗, 눈치가 빠르네! 이 마을은 겉보기엔 평화롭지만, 밤이 되면 진짜 얼굴을 보여줘.\n버니도 밤에는 꽤 다른 이야기를 꺼내곤 하거든.'
        ]
      }
    ],
    night: [
      {
        id: 'lighthouse',
        requires: 'story_lighthouse_unlocked',
        text: '등대에 무슨 일이 있어?',
        lines: [
          '등대는 배를 안내하기 위해서만 세워진 게 아니야.\n바다 건너에서 밀려오는 안개와 기억의 틈을 잠재우던 장치였지.',
          '불빛이 약해진 뒤로 밤마다 숲과 저택 주변에 이상한 흔적이 늘어나고 있어.'
        ],
        clueId: 'clue_fox_lighthouse',
        clueTitle: '안개를 잠재우던 등대의 역할',
        questHook: 'discover_lighthouse_clue'
      },
      {
        id: 'night_change',
        requires: 'story_night_unlocked',
        text: '밤에는 왜 달라지는 거야?',
        lines: [
          '후훗, 밤바람을 쐬면 낮에는 잊고 지내던 오래된 기억들이 스멀스멀 떠오르곤 해.',
          '달빛이 꼬리 끝까지 닿을 때쯤이면, 평소엔 그냥 지나치던 작은 흔적이나 숨겨진 문도 유독 또렷하게 보이거든.'
        ],
        clueId: 'clue_fox_beastkin',
        clueTitle: '달빛 아래 되살아나는 기억'
      },
      {
        id: 'island_secret',
        requires: 'story_island_secret_unlocked',
        text: '이 섬에 무슨 비밀이 있는 거야?',
        lines: [
          '밤 10시가 되면 마을 어딘가에 푸른 달빛 꽃이 피어난다는 이야기, 들어봤어?\n그 꽃과 오래된 저택, 그리고 꺼져가는 등대는 모두 하나의 과거로 이어져 있어.',
          '단서를 하나씩 모아가다 보면, 이 섬이 왜 너를 불렀는지 알게 될 거야.'
        ],
        clueId: 'clue_fox_island_secret',
        clueTitle: '달빛 꽃과 저택, 등대의 연결고리',
        questHook: 'discover_island_past_clue'
      }
    ]
  },

  laterLines: {
    day: [
      '그래! 언제든 이야기 나누고 싶으면 날 찾아와 줘.'
    ],
    night: [
      '그래, 밤길이 어두우니 발밑 조심해.\n다음에 또 달빛 아래에서 보자고.'
    ]
  }
};
