// LITTLE DAY 토끼 주민 '버니' 대사·조건 데이터 파일
// 나중에 대사나 조건을 고칠 때는 이 파일만 수정하면 됩니다.

export const RABBIT_NPC_DATA = {
  id: 'rabbit',
  name: '버니 (토끼 주민)',
  displayName: '버니',
  species: 'rabbit',
  dayRole: '토끼 주민',
  nightRole: '밤의 모습',
  portrait: '🐰',
  portraitType: 'rabbit',
  color: '#ffb3c8',
  accentColor: '#ff9eb8',
  talkable: true,
  // 기존 호환용 기본 대사
  dialogues: [
    '오늘은 꽃밭에 바람이 살랑살랑 불어서 기분이 참 좋아.'
  ],

  // 1) 평소 일상 대사 (선택지 없이 랜덤 1개 출력, 직전 대사 연속 제외)
  casualLines: {
    day: [
      '오늘은 꽃밭에 바람이 살랑살랑 불어서 기분이 참 좋아.\n물뿌리개만 들고 있어도 시간이 금방 가네.',
      '광장 깃발이 바람에 흔들리는 소리 들었어?\n보고 있으면 마음이 포근해져.',
      '새로 온 이웃이 생겨서 마을이 전보다 훨씬 활기차진 것 같아.\n천천히 둘러보다가 힘들면 벤치에서 쉬어 가!',
      '아침에 구운 당근 스콘 냄새가 여기까지 나네.\n나중에 카페 앞을 지나가면 꼭 한 번 맡아 봐.'
    ],
    night: [
      '밤이 되니까 낮보다 공기가 훨씬 차분해졌어.\n가로등 불빛 아래를 걷는 것도 꽤 괜찮지?',
      '귀가 길어서 그런지 밤에는 파도 소리가 더 또렷하게 들려.\n오늘은 물결이 유난히 잔잔하네.',
      '달빛이 꽃잎 위에 내려앉은 모습, 참 예쁘지 않아?\n낮이랑은 또 다른 분위기야.',
      '밤공기가 조금 서늘하네.\n너무 늦어지기 전에 별장에 들어가서 푹 쉬도록 해.'
    ]
  },

  // 2) 암시 대사 (조건 충족 시 일상 대사 대신 딱 1번 출력 + 후속 선택지)
  // 추후 새 퀘스트를 연결할 때는 follow-up 노드의 questHook에 퀘스트 훅을 넣어 주세요.
  hints: [
    {
      id: 'rabbit_after_flower_hint',
      requires: 'flower_quest_done',
      lines: [
        '폭시에게 분홍색 꽃을 전해 줬다며? 정말 다정하구나.\n참… 요즘 해가 지고 나면 언덕 너머 쪽에서 이상한 바람 소리가 들릴 때가 있어.'
      ],
      choices: [
        { id: 'ask_hint', text: '언덕 너머에서 무슨 소리가 나는데?', next: 'hint_reply' },
        { id: 'later', text: '다음에 이야기하자.', next: 'hint_later' }
      ],
      nodes: {
        hint_reply: {
          lines: [
            '글쎄, 꼭 오래된 종소리 같기도 하고… 내 기분 탓일지도 몰라.\n조금 더 분명해지면 그때 다시 이야기해 줄게.'
          ],
          next: null,
          questHook: null // 추후 새 퀘스트 연결 자리
        },
        hint_later: {
          lines: [
            '응, 별일 아닐 수도 있으니까 신경 쓰지 마.\n나중에 생각나면 또 들러 줘!'
          ],
          next: null
        }
      }
    }
  ],

  // 3) 조건부 이야기 선택지 (기본은 숨김, requires 조건 충족 시에만 표시 — 기존 대사·단서 보존)
  storyChoices: {
    day: [
      {
        id: 'lighthouse',
        requires: 'story_lighthouse_unlocked',
        text: '등대에 무슨 일이 있어?',
        lines: [
          '언덕 너머 낡은 등대 말이야? 낮에는 그냥 평범한 하얀 탑처럼 보이지만...',
          '며칠 전부터 해가 질 무렵이면 이상한 기척이 느껴진대.\n자세한 건 밤이 되어야 알 수 있을 것 같아.'
        ],
        questHook: 'hint_lighthouse_day'
      },
      {
        id: 'night_change',
        requires: 'story_night_unlocked',
        text: '밤에는 왜 달라지는 거야?',
        lines: [
          '어, 어라? 그걸 벌써 눈치챈 거야?\n낮에는 이렇게 포근한 토끼 모습으로 꽃밭을 돌보며 지내지만...',
          '밤 8시가 지나 달빛이 내려앉으면 우리 모두 조금 다른 모습이 되곤 해.\n밤에 다시 찾아오면 직접 느낄 수 있을 거야.'
        ]
      },
      {
        id: 'island_secret',
        requires: 'story_island_secret_unlocked',
        text: '이 섬에 무슨 비밀이 있는 거야?',
        lines: [
          '이 섬은 오래전부터 달빛과 깊은 인연이 있는 곳이야.\n낮에는 다정한 마을이지만, 밤이 되면 잊혀진 기억들이 깨어나곤 한대.',
          '북쪽 숲이나 달빛 섬 쪽에도 오래된 흔적이 남아 있다는 소문이 있어.'
        ]
      }
    ],
    night: [
      {
        id: 'lighthouse',
        requires: 'story_lighthouse_unlocked',
        text: '등대에 무슨 일이 있어?',
        lines: [
          '꺼져 있어야 할 등대 꼭대기에서, 달이 가장 높이 뜨는 밤마다 푸른 불빛이 스쳐 지나가.\n그 빛을 오래 바라본 주민은 다음 날 아침 기억을 잃고 말았어.',
          '네가 진실을 찾으려 한다면... 낮의 평온함에 속지 말고 등대의 흔적을 기억해 둬.'
        ],
        clueId: 'clue_rabbit_lighthouse',
        clueTitle: '밤의 등대와 푸른 불빛',
        questHook: 'discover_lighthouse_clue'
      },
      {
        id: 'night_change',
        requires: 'story_night_unlocked',
        text: '밤에는 왜 달라지는 거야?',
        lines: [
          '밤이 되면 귀가 조금 더 밝아져.\n낮에는 들리지 않던 바람 소리도, 풀잎 사이를 지나가는 작은 발소리도 들리거든.',
          '그런데 말이야… 이 섬의 밤에는 나만 들을 수 있는 소리가 하나 더 있어.'
        ],
        clueId: 'clue_rabbit_beastkin',
        clueTitle: '달빛 아래 깨어나는 감각'
      },
      {
        id: 'island_secret',
        requires: 'story_island_secret_unlocked',
        text: '이 섬에 무슨 비밀이 있는 거야?',
        lines: [
          '예전에는 이 섬에 등대지기와 숲의 수호자들이 함께 살았대.\n하지만 어느 붉은 달이 뜬 밤 이후로 모든 기록이 사라져 버렸어.',
          '어쩌면 밤의 폭시도 오래된 저택과 섬의 과거에 대해 무언가 알고 있을지 몰라.'
        ],
        clueId: 'clue_rabbit_island_past',
        clueTitle: '사라진 등대지기의 기록',
        questHook: 'discover_island_past_clue'
      }
    ]
  },

  // 이야기 선택지가 표시될 때 닫기용 기본 대사
  laterLines: {
    day: [
      '응, 천천히 마을을 둘러보렴!\n나중에 또 이야기하자.'
    ],
    night: [
      '조심해서 돌아가...\n밤길이 어두우니 가로등 불빛 아래로 걷는 게 좋아.'
    ]
  }
};
