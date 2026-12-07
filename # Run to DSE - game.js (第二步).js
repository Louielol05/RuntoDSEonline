# Run to DSE - game.js (第二步)

let soundEnabled=true,audioCtx=null;function playTone(f,t='square',d=.08,v=.06){if(!soundEnabled)return;try{if(!audioCtx){const A=window.AudioContext||window.webkitAudioContext;if(A)audioCtx=new A()}if(!audioCtx)return;if(audioCtx.state==='suspended')audioCtx.resume();const o=audioCtx.createOscillator(),g=audioCtx.createGain();o.type=t;o.frequency.setValueAtTime(f,audioCtx.currentTime);g.gain.setValueAtTime(v,audioCtx.currentTime);g.gain.exponentialRampToValueAtTime(.001,audioCtx.currentTime+d);o.connect(g);g.connect(audioCtx.destination);o.start();o.stop(audioCtx.currentTime+d)}catch(e){}}function sfxSelect(){playTone(660)}function sfxConfirm(){playTone(523);setTimeout(()=>playTone(784,'square',.1),60)}function sfxAlert(){playTone(880,'sawtooth');setTimeout(()=>playTone(440,'sawtooth',.14),80)}function sfxHit(){playTone(160,'sawtooth',.15,.1)}function toggleSound(){soundEnabled=!soundEnabled;document.getElementById('sound-btn').innerText=soundEnabled?'🔊 音效: 開':'🔇 音效: 關'}
const BUILDINGS=[
  {id:'HOME',name:'屋企',x:2,y:2,desc:'返屋企瞓覺休息或在家溫書'},
  {id:'LIBRARY',name:'自修室',x:8,y:2,desc:'免費冷氣自修室！專注操卷提升預測分'},
  {id:'TUTOR',name:'補習社',x:8,y:7,desc:'課金報讀皇牌精讀班 ($450/期)'},
  {id:'SHOP',name:'便利店',x:2,y:7,desc:'買齋啡補精神、食健康餐，或打兼職賺錢'}
];
const state={
  daysLeft:300,score:13.5,willpower:65,stamina:65,health:75,money:500,happiness:55,
  pastPaperCount:0,tutorCount:0,tags:new Set(),tagLabels:{},family:{},subjectLoad:null,
  milestonesDone:new Set(),jupasSubmitted:false,jupasChoices:[],eappApplied:false,
  eappProgram:null,goal:null,jupasA1Forced:false,playerPos:{x:5,y:4},stepCount:0,
  currentView:'title-view',battleContext:null,usedEvents:new Set(),eventQueue:[],
  summerChoice:null,hadMentalCrisis:false,hadBullyTolerate:false,hadPeerDistance:false,
  hadSocialFomo:false,hadSiblingCare:false,lastAllowanceDay:300
};
const FAMILY_POOLS={
  econ:[
    {tag:'ECON_POOR',weight:49,probLabel:'全港約 49%',initMoney:120,allowance:0,titlePart:'基層拮据',descPart:'屋企經濟緊絀（開局 $120，無定期零用錢），補習同升學開支要靠自己精打細算或兼職賺取。',happyMod:-4,hpMod:-8,stamMod:-5,scoreMod:-.5},
    {tag:'ECON_MIDDLE',weight:41,probLabel:'全港約 41%',initMoney:650,allowance:300,titlePart:'中產小康',descPart:'家境尚算平穩（開局 $650），足以應付基本溫書參考書開支。',happyMod:0,hpMod:0,stamMod:0,scoreMod:0},
    {tag:'ECON_RICH',weight:10,probLabel:'全港約 10%',initMoney:2800,allowance:900,titlePart:'優渥富裕',descPart:'物質資源充裕（開局 $2,800），補習天王課程同參考書唔使愁。',happyMod:5,hpMod:8,stamMod:5,scoreMod:1.5}
  ],
  style:[
    {tag:'STYLE_HELICOPTER',weight:26,badge:'高壓干預型',allowMult:.6,titlePart:'直昇機監控家庭',descPart:'父母對你嘅前途極度焦慮，習慣事事干預並嚴控零用錢，隨時突擊檢查你嘅進度同 JUPAS 志願。',happyMod:-7,willMod:-15,stamMod:-10},
    {tag:'STYLE_PRAGMATIC',weight:28,badge:'務實導向型',allowMult:1.0,titlePart:'講求實際家庭',descPart:'父母作風務實，唔會盲目逼你讀神科，但非常重視你將來養唔養得起自己。',happyMod:0,willMod:0,stamMod:0},
    {tag:'STYLE_LEGACY',weight:14,badge:'期望包袱型',allowMult:1.0,titlePart:'重視面子傳統家庭',descPart:'屋企人好在意親戚世叔伯點睇你入邊間大學、讀邊科，無形期望重如泰山。',happyMod:-4,willMod:-10,stamMod:-5},
    {tag:'STYLE_SUPPORTIVE',weight:18,badge:'開明支持型',allowMult:1.2,titlePart:'開明體諒家庭',descPart:'父母尊重你嘅個人志向，深信行行出狀元，會喺背後默默支持你。',happyMod:8,willMod:12,stamMod:8},
    {tag:'STYLE_NEGLECT',weight:14,badge:'冷漠放任型',allowMult:.5,titlePart:'各自顧各自冷漠家庭',descPart:'父母對你嘅學業同選科完全不聞不問，零干預亦零情緒價值，全靠你自己硬撐。',happyMod:-8,willMod:-5,stamMod:-6}
  ],
  env:[
    {tag:'ENV_CROWDED',weight:35,descPart:'屋企空間狹窄嘈吵，喺屋企好難專心溫書。',happyMod:-5,hpMod:-6,stamMod:-8},
    {tag:'ENV_NORMAL',weight:45,descPart:'居住環境一般，有基本書檯可以溫習。',happyMod:0,hpMod:0,stamMod:0},
    {tag:'ENV_SPACIOUS',weight:20,descPart:'你有自己嘅寧靜大房，喺屋企溫書效率相當唔錯。',happyMod:5,hpMod:5,stamMod:8}
  ],
  dyn:[
    {tag:'DYN_HARMONY',weight:52,descPart:'',happyMod:4,willMod:0,hpMod:4},
    {tag:'DYN_SIBLING',weight:30,descPart:'加上屋企有細佬妹要照顧，間中要分心處理家務。',happyMod:-1,willMod:5,stamMod:-6},
    {tag:'DYN_SINGLE',weight:18,descPart:'父母工時長少在家，你比同齡人更早學識獨立。',happyMod:-2,willMod:8,hpMod:-5}
  ]
};
const SUBJECT_LOADS=[
  {id:'LOAD_3X',weight:35,name:'3X（三科選修）',desc:'中五修讀三科選修，知識面廣但溫書工作量極大。',stamMod:-5,scoreMod:.5},
  {id:'LOAD_2X_APL',weight:25,name:'2X + ApL（兩科選修＋應用學習）',desc:'除兩科選修外，另修讀應用學習課程（ApL），兼顧實務技能。',stamMod:-2,scoreMod:.2},
  {id:'LOAD_2X',weight:40,name:'2X（兩科選修）',desc:'標準兩科選修配置（已達最低選修要求，中六無法再 Drop 科）。',stamMod:2,scoreMod:0}
];
const JUPAS_PROGRAMS=[
  {id:'HKU_MBBS',uni:'港大 HKU',name:'內外全科醫學士 (MBBS)',reqScore:33,category:'PRESTIGE',label:'港大醫科'},
  {id:'CUHK_MBCHB',uni:'中大 CUHK',name:'內外全科醫學士 (環球醫學)',reqScore:33,category:'PRESTIGE',label:'中大醫科'},
  {id:'HKUST_GBUS',uni:'科大 HKUST',name:'環球商業管理 (GBUS)',reqScore:31,category:'PRESTIGE',label:'科大環商'},
  {id:'HKU_LLB',uni:'港大 HKU',name:'法學士 (LLB)',reqScore:29,category:'PRESTIGE',label:'港大法律'},
  {id:'CUHK_QFIN',uni:'中大 CUHK',name:'計量金融學及風險管理科學',reqScore:29,category:'PRESTIGE',label:'中大計量金融'},
  {id:'POLYU_PHYSIO',uni:'理大 PolyU',name:'物理治療學 (榮譽) 理學士',reqScore:28,category:'PRAGMATIC',label:'理大物理治療'},
  {id:'HKUST_CS',uni:'科大 HKUST',name:'計算機科學 / 數據科學',reqScore:26,category:'PRAGMATIC',label:'科大CS'},
  {id:'HKU_ARCH',uni:'港大 HKU',name:'建築學文學士',reqScore:26,category:'BALANCED',label:'港大建築'},
  {id:'HKU_SOCSCI',uni:'港大 HKU',name:'社會科學學士（心理 / 政治 / 社會學）',reqScore:25,category:'BALANCED',label:'港大社科'},
  {id:'CUHK_NURS',uni:'中大 CUHK',name:'護理學學士',reqScore:24,category:'PRAGMATIC',label:'中大護理'},
  {id:'HKU_BSW',uni:'港大 HKU',name:'社會工作學學士 (BSW)',reqScore:24,category:'BALANCED',label:'港大社工'},
  {id:'CUHK_COMM',uni:'中大 CUHK',name:'新聞與傳播學',reqScore:24,category:'BALANCED',label:'中大新傳'},
  {id:'HKU_ARTS',uni:'港大 HKU',name:'文學士（歷史 / 哲學 / 語言學）',reqScore:23,category:'PASSION',label:'港大文學院'},
  {id:'CUHK_SCI_ENG',uni:'中大 CUHK',name:'理學 / 工程學大類收生',reqScore:22,category:'PRAGMATIC',label:'中大理工程'},
  {id:'HKBU_BSW',uni:'浸大 HKBU',name:'社會工作學士 (榮譽)',reqScore:22,category:'BALANCED',label:'浸大社工'},
  {id:'CITYU_SCM',uni:'城大 CityU',name:'創意媒體 / 設計學學士',reqScore:22,category:'PASSION',label:'城大創意媒體'},
  {id:'EDUHK_LANG',uni:'教大 EdUHK',name:'中國語文 / 英國語文教育榮譽學士',reqScore:22,category:'BALANCED',label:'教大語文教育'},
  {id:'EDUHK_STEM',uni:'教大 EdUHK',name:'數學 / 科學教育榮譽學士',reqScore:21,category:'BALANCED',label:'教大數理教育'},
  {id:'HKBU_VA',uni:'浸大 HKBU',name:'視覺藝術 / 電影電視學士',reqScore:20,category:'PASSION',label:'浸大視藝電影'},
  {id:'CITYU_BBA',uni:'城大 CityU',name:'工商管理學士 (BBA)',reqScore:20,category:'PRAGMATIC',label:'城大BBA'},
  {id:'LINGU_SOCSCI',uni:'嶺大 LingU',name:'社會科學（心理 / 公共政策）/ 文化研究',reqScore:19,category:'PASSION',label:'嶺大社科文研'},
  {id:'SSSDP_NURS',uni:'都大/東華 SSSDP',name:'護理學 (榮譽) 健康科學學士',reqScore:17,category:'PRAGMATIC',label:'SSSDP護理'}
];
const JUPAS_SLOTS=[
  {code:'A1',band:'A',label:'🥇 Band A1（首選夢想志願）',defaultIdx:15},
  {code:'A2',band:'A',label:'🥈 Band A2（次選核心志願）',defaultIdx:11},
  {code:'A3',band:'A',label:'🥉 Band A3（Band A 穩陣線）',defaultIdx:14},
  {code:'B',band:'B',label:'🔹 Band B（第四志願：中堅選擇）',defaultIdx:19},
  {code:'C',band:'C',label:'🛡️ Band C（第五志願：安全網防線）',defaultIdx:21}
];
const EAPP_PROGRAMS=[
  {id:'HSU_BBA_COMM',inst:'恒大 HSUHK',name:'新聞及傳播 / 工商管理自資學士',type:'SELF_DEGREE',reqScore:16,label:'恒大自資學士'},
  {id:'SYU_SW_PSY',inst:'樹仁 SYU',name:'社會工作 / 輔導及心理學自資學士',type:'SELF_DEGREE',reqScore:17,label:'樹仁社工心理'},
  {id:'HKCC_DESIGN',inst:'理大 HKCC',name:'設計學 / 傳理及數碼媒體副學士',type:'ASSO_HD',reqScore:12,label:'HKCC設計傳理'},
  {id:'HKCC_SOCSCI',inst:'理大 HKCC',name:'社會科學 / 護理健康學副學士',type:'ASSO_HD',reqScore:12,label:'HKCC社科健康'},
  {id:'SPACE_ARTS',inst:'港大附屬學院',name:'文學 / 社會科學 / 工商管理副學士',type:'ASSO_HD',reqScore:12,label:'SPACE副學士'},
  {id:'IVE_IT_ENG',inst:'IVE 專業教育學院',name:'軟件工程 / 工程學高級文憑 (HD)',type:'ASSO_HD',reqScore:10,label:'IVE工程HD'}
];
function calcParentPersuadeChance(){
  let c=35;
  if(state.tags.has('ACT_SELF_FUNDED'))c+=40;else if(state.tags.has('ACT_PARTTIME'))c+=18;
  if(state.tags.has('STATE_MENTOR'))c+=18;if(state.tags.has('ACT_PORTFOLIO'))c+=15;if(state.willpower>=80)c+=12;
  if(state.health<40)c-=20;if(state.tags.has('ECON_POOR')&&!state.tags.has('ACT_PARTTIME'))c-=22;
  if(state.tags.has('ACT_TUTOR_DEBT'))c-=15;if(state.tags.has('STYLE_HELICOPTER'))c-=12;
  return Math.min(95,Math.max(10,Math.round(c)));
}
const EVENT_DECK=[
  {id:'EVT_JUPAS_CHECK',prob:.65,condition:()=>state.jupasSubmitted&&state.goal&&state.daysLeft<=195&&state.daysLeft>=75&&state.tags.has('STYLE_HELICOPTER')&&!state.usedEvents.has('EVT_JUPAS_CHECK'),title:'❗ 深夜突襲：直昇機家長查閱 JUPAS！',desc:()=>`遞交 JUPAS 後，父母突然要求登入你個 Account 檢查！見到你 Band A1 竟然填咗【${state.goal.uni} ${state.goal.name}】，父母當場黑面：「讀呢科出嚟點搵食？即刻同我改！」`,choices:[
    {text:()=>`🔥 企硬爭取保留志願：「我自己人生我自己負責！」（說服率 ${calcParentPersuadeChance()}%）`,effect:()=>{state.usedEvents.add('EVT_JUPAS_CHECK');if(Math.random()*100<calcParentPersuadeChance()){addTag('STATE_COLDWAR','❄️家庭冷戰');modifyStats({will:8,happy:-4});nextQueuedEvent('✅【爭取成功】你嘅理據同底氣令父母無言以對，成功守住 Band A1！但屋企進入冷戰。')}else{state.jupasA1Forced=true;modifyStats({will:-30,happy:-14});nextQueuedEvent('❌【反對無效】父母以斷絕學費支援強硬施壓，你最終被迫喺螢幕前將 Band A1 改為穩定專科……')}}},
    {text:'📊 理性展示學科出路與就業數據爭取緩兵（需意志 ≥ 55%）',reqWill:55,effect:()=>{state.usedEvents.add('EVT_JUPAS_CHECK');modifyStats({will:4,stam:-8,happy:-2});nextQueuedEvent('父母睇完資料後暫時無再逼你改科，但依然密切監視你嘅成績。')}},
    {text:'🎭 陽奉陰違：當面改做神科，轉頭自己上網改返首選科',effect:()=>{state.usedEvents.add('EVT_JUPAS_CHECK');addTag('ACT_SECRET_JUPAS','🤫偷改JUPAS');modifyStats({will:-5,happy:-5});nextQueuedEvent('你暫時過咗骨，但放榜嗰日如果穿煲將迎來更大風暴……')}},
    {text:'😔 無奈屈服：喺父母監視下改報「穩定賺錢專科」',effect:()=>{state.usedEvents.add('EVT_JUPAS_CHECK');state.jupasA1Forced=true;modifyStats({will:-26,happy:-12});nextQueuedEvent('你撳咗確認更改，父母滿意離開，但你望住螢幕覺得好空虛。')}}
  ]},
  {id:'EVT_SIBLING_CARE',prob:.42,condition:()=>state.daysLeft<=225&&state.tags.has('DYN_SIBLING')&&!state.usedEvents.has('EVT_SIBLING_CARE'),title:'👶 家庭責任：父母加班要照顧細佬妹',desc:()=>'臨近測驗週，父母臨時要加班未能準時返屋企，細佬妹功課唔識做又扭計，成個屋企嘈到拆天。',choices:[
    {text:'🤝 放低溫書幫細佬妹補習／煮飯（-0.5分, -14精神, +6意志）',effect:()=>{state.usedEvents.add('EVT_SIBLING_CARE');state.hadSiblingCare=true;modifyStats({score:-.5,stam:-14,will:6,happy:8});nextQueuedEvent('你犧牲咗自己嘅溫書時間照顧弟妹，屋企充滿溫暖但溫習進度落後咗少少。')}},
    {text:'🧩 安排細佬妹自己畫畫／睇書，喺旁邊輪流溫習（+0.1分, -12精神）',effect:()=>{state.usedEvents.add('EVT_SIBLING_CARE');state.hadSiblingCare=true;modifyStats({score:.1,stam:-12,happy:2});nextQueuedEvent('你一邊睇住弟妹一邊抽空睇筆記，兩頭兼顧格外吃力。')}},
    {text:'💬 聯絡父母交代情況，請佢哋盡量早少少返屋企（+0.3分, -8精神, +3意志）',effect:()=>{state.usedEvents.add('EVT_SIBLING_CARE');state.hadSiblingCare=true;modifyStats({score:.3,stam:-8,will:3});nextQueuedEvent('父母趕返屋企接手後，你終於騰出完整時間重新專注溫習。')}},
    {text:'🎧 戴耳機鎖房門唔理，專心操自己份卷（+0.9分, -12精神）',effect:()=>{state.usedEvents.add('EVT_SIBLING_CARE');state.hadSiblingCare=true;modifyStats({score:.9,stam:-12,happy:-6});nextQueuedEvent('你完成咗份練習卷，但聽住出面弟妹喊聲內心有少少內疚。')}}
  ]},
  {id:'EVT_PEER_DISTANCE',prob:.38,condition:()=>state.daysLeft<=215&&(state.summerChoice==='DRILL'||state.summerChoice==='WORK'||state.pastPaperCount>=2)&&!state.usedEvents.has('EVT_PEER_DISTANCE'),title:'🚶 朋輩距離：發現自己被朋友疏遠',desc:()=>'因為暑假同平時太過投入操卷／返工，你發現原本成日一齊食飯嘅 Friend Group 開咗新群組，約去玩同慶祝生日都無再叫你。',choices:[
    {text:'💬 主動約食個快飯維繫感情（-$80, -8精神）',reqMoney:80,effect:()=>{state.usedEvents.add('EVT_PEER_DISTANCE');modifyStats({money:-80,stam:-8,happy:8});nextQueuedEvent('見面傾返偈之後發現大家只係怕阻住你溫書，友情重新拉近！')}},
    {text:'📱 喺群組留言約定考完 DSE 再一齊去旅行（+3意志, -4精神）',effect:()=>{state.usedEvents.add('EVT_PEER_DISTANCE');state.hadPeerDistance=true;modifyStats({will:3,stam:-4,happy:3});nextQueuedEvent('朋友紛紛讚好約定，你心入面踏實返少少。')}},
    {text:'📚 專注眼前目標：「考完 DSE 再算啦！」（+1.1分, +4意志, -8精神）',effect:()=>{state.usedEvents.add('EVT_PEER_DISTANCE');state.hadPeerDistance=true;modifyStats({score:1.1,will:4,stam:-8,happy:-8});nextQueuedEvent('你將社交放埋一邊獨自埋首苦讀，成績推進但感覺有啲孤單。')}},
    {text:'🥀 默默退出共同群組，獨自鑽牛角尖（-12精神, -5意志）',effect:()=>{state.usedEvents.add('EVT_PEER_DISTANCE');state.hadPeerDistance=true;modifyStats({stam:-12,will:-5,happy:-12});nextQueuedEvent('你收埋自己唔再主動聯絡同學，孤獨感令備戰壓力更沉重。')}}
  ]},
  {id:'EVT_SCHOOL_BULLY',prob:.32,condition:()=>state.daysLeft<=205&&!state.usedEvents.has('EVT_SCHOOL_BULLY'),title:'👊 校園排擠：同學冷嘲熱諷與針對',desc:()=>'班上有幾個搞事同學成日針對你——喺背後笑你「死讀書書呆子／窮酸／發白日夢」，甚至故意收埋你份筆記！',choices:[
    {text:'🛡️ 冷靜企硬反擊＋向班主任／社工反映（+8意志, -8精神）',effect:()=>{state.usedEvents.add('EVT_SCHOOL_BULLY');addTag('STATE_MENTOR','🌟師長力撐');modifyStats({will:8,stam:-8,happy:2});nextQueuedEvent('班主任嚴肅介入處理，搞事同學唔敢再埋身針對你！')}},
    {text:'🗣️ 當眾有理有據反駁：「考好你自己先啦！」（需意志 ≥ 60%）',reqWill:60,effect:()=>{state.usedEvents.add('EVT_SCHOOL_BULLY');modifyStats({will:7,stam:-6,happy:2});nextQueuedEvent('你氣場全開反駁令對方當場語塞，成功震懾住佢哋！')}},
    {text:'🎧 轉去公共自修室避開佢哋（+0.6分, -8精神｜⚠️可能再發）',effect:()=>{state.hadBullyTolerate=true;modifyStats({score:.6,stam:-8,happy:-6});nextQueuedEvent('你暫時避開咗佢哋，但因為無正面處理，佢哋之後可能仲會再針對你……')}},
    {text:'🤐 忍氣吞聲死頂，當聽唔到（-12精神, -6意志｜⚠️可能再發）',effect:()=>{state.hadBullyTolerate=true;modifyStats({stam:-12,will:-6,happy:-11});nextQueuedEvent('你選擇沉默忍讓，但對方見你唔敢出聲，日後好可能會變本加厲！')}}
  ]},
  {id:'EVT_TEACHER_TARGET',prob:.32,condition:()=>state.daysLeft<=195&&!state.usedEvents.has('EVT_TEACHER_TARGET'),title:'😠 課堂針對：科任老師當眾冷言冷語',desc:()=>'某位嚴厲科任老師次次上堂都專登點你名答最難嘅題目，派卷時仲當眾潑冷水：「你呢啲底子，連入大學門檻都危危乎啦！」',choices:[
    {text:'🔥 化悲憤為力量，操爆嗰科用實力打臉（+1.6分, +6意志, -16精神）',effect:()=>{state.usedEvents.add('EVT_TEACHER_TARGET');modifyStats({score:1.6,will:6,stam:-16,happy:-4});nextQueuedEvent('你咬緊牙關狂操嗰科歷屆試題，誓要用成績令老師刮目相看！')}},
    {text:'📝 課後禮貌請教改進方向，嘗試打破偏見（+0.9分, +4意志, -8精神）',effect:()=>{state.usedEvents.add('EVT_TEACHER_TARGET');modifyStats({score:.9,will:4,stam:-8,happy:2});nextQueuedEvent('見你態度誠懇，老師語氣軟化並指點咗幾個答題關鍵。')}},
    {text:'🧘 左耳入右耳出，專注自己整體 Best 5 策略（+5精神）',effect:()=>{state.usedEvents.add('EVT_TEACHER_TARGET');modifyStats({stam:5,happy:3});nextQueuedEvent('你深明一科代表唔到全部，無俾老師嘅負能量影響心情。')}},
    {text:'😞 自我懷疑陷入低潮，上堂完全聽唔入耳（-0.4分, -12精神, -6意志）',effect:()=>{state.usedEvents.add('EVT_TEACHER_TARGET');modifyStats({score:-.4,stam:-12,will:-6,happy:-10});nextQueuedEvent('當眾被否定令你自信受挫，連續幾堂都提唔起勁溫習。')}}
  ]},
  {id:'EVT_SOCIAL_FOMO',prob:.35,condition:()=>state.daysLeft<=180&&!state.usedEvents.has('EVT_SOCIAL_FOMO'),title:'📱 深夜滑手機：Threads / IG「同屆卷王」焦慮',desc:()=>'夜晚碌手機見到隔離班學霸同 Threads 有人晒「今日做完 5 份 Past Paper 筆記」，留言區個個話自己已經溫完兩輪，令你突然好焦慮。',choices:[
    {text:'📵 暫時 Del App 專注自己溫書時間表（+0.9分, +5意志）',effect:()=>{state.usedEvents.add('EVT_SOCIAL_FOMO');modifyStats({score:.9,will:5,happy:4});nextQueuedEvent('關掉外界雜音之後，你重新跟住自己嘅步伐穩步前進！')}},
    {text:'🛌 保持平常心，準時熄燈瞓覺養足精神（+12精神, +8健康）',effect:()=>{state.usedEvents.add('EVT_SOCIAL_FOMO');modifyStats({stam:12,hp:8,happy:4});nextQueuedEvent('你深明瞓得好先至吸收到，安心瞓咗個好覺。')}},
    {text:'⚡ 焦慮跟風開夜車補操一份 Past Paper（+1.2分, -16精神, -6健康）',effect:()=>{state.usedEvents.add('EVT_SOCIAL_FOMO');state.hadSocialFomo=true;modifyStats({score:1.2,stam:-16,hp:-6,happy:-4});nextQueuedEvent('你勉強捱夜操完一份卷，但第二朝起身精神嚴重透支。')}},
    {text:'😰 越碌越驚陷入嚴重自我懷疑，失眠到天光（-16精神, -8健康, -5意志）',effect:()=>{state.usedEvents.add('EVT_SOCIAL_FOMO');state.hadSocialFomo=true;modifyStats({stam:-16,hp:-8,will:-5,happy:-10});nextQueuedEvent('比較焦慮令你成晚輾轉反側，精神同健康雙雙下跌。')}}
  ]},
  {id:'EVT_NEGLECT_SILENCE',prob:.55,condition:()=>state.daysLeft<=170&&state.tags.has('STYLE_NEGLECT')&&!state.usedEvents.has('EVT_NEGLECT_SILENCE'),title:'🚪 客廳嘅沉默：無人過問嘅成績表',desc:()=>'派發校內評估與 JUPAS 確認信當晚，父母返到屋企只係掃咗一眼就各自入房睇電話，由頭到尾無問過一句你報咗咩科、辛唔辛苦。',choices:[
    {text:'🥀 感到失落，但明白只能靠自己為前途負責（+6意志, -10精神）',effect:()=>{state.usedEvents.add('EVT_NEGLECT_SILENCE');addTag('TAG_SELF_RELIANT','🧭孤身前行');modifyStats({will:6,stam:-10,happy:-6});nextQueuedEvent('無人干預代表絕對自由，亦代表無人兜底。')}},
    {text:'🧑‍🏫 搵學校社工或老師傾訴，尋找外界情緒支援（+8精神）',effect:()=>{state.usedEvents.add('EVT_NEGLECT_SILENCE');addTag('STATE_MENTOR','🌟師長力撐');modifyStats({stam:8,happy:6});nextQueuedEvent('老師耐心聽完你嘅想法並給予肯定，令你唔再孤軍作戰。')}},
    {text:'🤝 約戰友去自修室互相打氣（+5精神, +3意志）',effect:()=>{state.usedEvents.add('EVT_NEGLECT_SILENCE');modifyStats({stam:5,will:3,happy:4});nextQueuedEvent('同路人嘅陪伴填補咗屋企冰冷嘅氣氛。')}},
    {text:'🌫️ 自我封閉喺房打機逃避現實（-12精神, -6健康）',effect:()=>{state.usedEvents.add('EVT_NEGLECT_SILENCE');modifyStats({stam:-12,hp:-6,happy:-10});nextQueuedEvent('你躲喺虛擬世界入面逃避，結果越玩越空虛。')}}
  ]},
  {id:'EVT_LEGACY_DINNER',prob:.55,condition:()=>state.jupasSubmitted&&state.goal&&state.daysLeft<=190&&state.tags.has('STYLE_LEGACY')&&!state.usedEvents.has('EVT_LEGACY_DINNER'),title:'🏛️ 家族飯局：世叔伯嘅「順便關照」',desc:()=>`家族飯局上，做醫生嘅世叔伯笑住講：「聽你阿爸講你今年考 DSE，我已經同醫學院嗰邊打咗招呼，到時實關照你！」全檯親戚望住你。`,choices:[
    {text:()=>`🗣️ 當眾禮貌澄清：「多謝世叔伯，但我 A1 報咗${state.goal?state.goal.label:'心儀學科'}。」（+8意志, -10精神）`,effect:()=>{state.usedEvents.add('EVT_LEGACY_DINNER');addTag('STATE_COLDWAR','❄️家族壓力');modifyStats({will:8,stam:-10,happy:-3});nextQueuedEvent('全場靜咗三秒，父母面色好難看，但你講出咗心底話。')}},
    {text:'💬 私下同父母坦誠溝通希望尊重自己選擇（+4意志, -8精神）',effect:()=>{state.usedEvents.add('EVT_LEGACY_DINNER');modifyStats({will:4,stam:-8,happy:-2});nextQueuedEvent('雖然父母仲係好在意親戚眼光，但至少聽入咗你嘅想法。')}},
    {text:'🤐 含糊微笑帶過，唔敢當場落父母面（-15意志, -10精神）',effect:()=>{state.usedEvents.add('EVT_LEGACY_DINNER');modifyStats({will:-15,stam:-10,happy:-7});nextQueuedEvent('你吞返句說話落肚，家族期望嘅無形重擔令你更壓抑。')}},
    {text:'📚 借口要溫書提早禮貌離席去自修室（+0.8分, -8精神）',effect:()=>{state.usedEvents.add('EVT_LEGACY_DINNER');modifyStats({score:.8,stam:-8,happy:-2});nextQueuedEvent('你避開咗飯局嘅比較話題，轉去自修室靜靜操卷。')}}
  ]},
  {id:'EVT_POOR_EMERGENCY',prob:.55,condition:()=>state.daysLeft<=225&&state.tags.has('ECON_POOR')&&!state.usedEvents.has('EVT_POOR_EMERGENCY'),title:'💸 突發開支：屋企雪櫃壞咗要急換',desc:()=>'放學返到屋企，發現部用咗十幾年嘅雪櫃壞咗，屋企人正為幾千蚊維修費發愁。',choices:[
    {text:'🤝 拎出自己兼職賺返嚟嘅 $350 幫補屋企（-$350, +6意志）',reqTag:'ACT_PARTTIME',effect:()=>{state.usedEvents.add('EVT_POOR_EMERGENCY');addTag('TAG_FILIAL','❤️體恤家庭');modifyStats({money:-350,will:6,happy:8});nextQueuedEvent('父母好感動你咁生性，屋企氣氛變得好溫暖！')}},
    {text:'🍔 假日急做兩日散工賺錢幫補（+$200, -16精神）',effect:()=>{state.usedEvents.add('EVT_POOR_EMERGENCY');addTag('ACT_PARTTIME','💼兼職儲錢');modifyStats({money:200,stam:-16,happy:3});nextQueuedEvent('雖然好攰，但賺到少少錢幫輕屋企開支。')}},
    {text:'📖 更加發奮免費溫書，希望將來改善屋企生活（+1.4分, -14精神）',effect:()=>{state.usedEvents.add('EVT_POOR_EMERGENCY');modifyStats({score:1.4,stam:-14,happy:-2});nextQueuedEvent('你將無力感化為動力，喺自修室留到最後一刻先走。')}},
    {text:'🍱 自己慳返啲飯錢幫補屋企（-10健康, -6精神）',effect:()=>{state.usedEvents.add('EVT_POOR_EMERGENCY');modifyStats({hp:-10,stam:-6,happy:3});nextQueuedEvent('你連續幾星期食得超簡單，雖然慳到錢但身體明顯變差。')}}
  ]},
  {id:'EVT_SUPPORTIVE_SOUP',prob:.55,condition:()=>state.daysLeft<=120&&state.tags.has('STYLE_SUPPORTIVE')&&!state.usedEvents.has('EVT_SUPPORTIVE_SOUP'),title:'🍲 深夜溫書時嘅一碗愛心湯水',desc:()=>'凌晨一點，屋企人輕手輕腳擺低一碗熱辣辣嘅湯水：「唔好溫得太夜呀，無論考成點，我哋都支持你行自己鍾意嘅路。」',choices:[
    {text:'🥰 飲晒碗湯同父母傾陣偈，放鬆心情（+12健康, +14精神, +6意志）',effect:()=>{state.usedEvents.add('EVT_SUPPORTIVE_SOUP');modifyStats({hp:12,stam:14,will:6,happy:8});nextQueuedEvent('暖意湧上心頭，你感覺自己充滿力量！')}},
    {text:'📖 飲完湯趁精神好再衝多一小時溫習（+1.1分, +8健康, +4精神）',effect:()=>{state.usedEvents.add('EVT_SUPPORTIVE_SOUP');modifyStats({score:1.1,hp:8,stam:4,happy:5});nextQueuedEvent('飲完熱湯頭腦清醒晒，高效率完成一組練習！')}},
    {text:'🛌 飲完湯乖乖熄燈早啲瞓覺（+10健康, +18精神）',effect:()=>{state.usedEvents.add('EVT_SUPPORTIVE_SOUP');modifyStats({hp:10,stam:18,happy:6});nextQueuedEvent('你聽父母話早啲休息，第二朝精神飽滿！')}},
    {text:'💌 寫張心意卡多謝父母一直嘅體諒（+8意志, +8健康）',effect:()=>{state.usedEvents.add('EVT_SUPPORTIVE_SOUP');modifyStats({will:8,hp:8,happy:9});nextQueuedEvent('屋企人見到張卡好開心，家庭氛圍無比溫暖。')}}
  ]}
];
function drawPixelStudent(c,x,y,f=0){c.fillStyle='rgba(15,23,42,.35)';c.fillRect(x+1,y+16,10,2);c.fillStyle='#0f172a';c.fillRect(x+2,y,7,3);c.fillStyle='#fde68a';c.fillRect(x+3,y+3,6,4);c.fillStyle='#fff';c.fillRect(x+2,y+7,7,6);c.fillStyle='#dc2626';c.fillRect(x+6,y+7,2,4);c.fillStyle='#1e3a8a';c.fillRect(x-1,y+7,3,6);c.fillStyle='#1e293b';if(f%2===0){c.fillRect(x+1,y+13,3,4);c.fillRect(x+6,y+12,4,3)}else{c.fillRect(x+2,y+12,4,3);c.fillRect(x+6,y+13,3,4)}}function drawPixelBuilding(c,t,x,y){c.fillStyle='#0f172a';c.fillRect(x-1,y+3,38,22);if(t==='HOME'){c.fillStyle='#f8fafc';c.fillRect(x,y+4,36,20);c.fillStyle='#dc2626';c.fillRect(x-2,y+1,40,4);c.fillStyle='#0f172a';c.fillRect(x+15,y+14,6,10);c.fillStyle='#38bdf8';c.fillRect(x+4,y+8,7,6);c.fillRect(x+25,y+8,7,6)}else if(t==='LIBRARY'){c.fillStyle='#e2e8f0';c.fillRect(x,y+4,36,20);c.fillStyle='#1d4ed8';c.fillRect(x-2,y+1,40,4);c.fillStyle='#facc15';c.fillRect(x+15,y+6,6,6);c.fillStyle='#0f172a';c.fillRect(x+17,y+7,1,3);c.fillRect(x+17,y+9,3,1);c.fillRect(x+14,y+15,8,9)}else if(t==='TUTOR'){c.fillStyle='#312e81';c.fillRect(x,y+2,36,22);c.fillStyle='#60a5fa';for(let w=3;w<=27;w+=8){c.fillRect(x+w,y+11,5,4);c.fillRect(x+w,y+17,5,4)}c.fillStyle='#facc15';c.fillRect(x+2,y+4,32,5);c.fillStyle='#dc2626';c.fillRect(x+5,y+5,4,3);c.fillRect(x+12,y+5,4,3);c.fillRect(x+19,y+5,4,3)}else{c.fillStyle='#fef3c7';c.fillRect(x,y+4,36,20);c.fillStyle='#ea580c';c.fillRect(x-1,y+2,38,4);c.fillStyle='#16a34a';c.fillRect(x-1,y+6,38,2);c.fillStyle='#38bdf8';c.fillRect(x+3,y+10,18,9);c.fillStyle='#0f172a';c.fillRect(x+24,y+11,8,13)}}
function initAllPixelSprites(){try{const tc=document.getElementById('title-pixel-art');if(tc){const c=tc.getContext('2d');c.imageSmoothingEnabled=false;c.fillStyle='#60a5fa';c.fillRect(0,0,110,44);c.fillStyle='#fff';c.fillRect(12,8,18,5);c.fillRect(76,11,20,5);c.fillStyle='#93c5fd';c.fillRect(6,22,14,22);c.fillRect(24,16,12,28);c.fillRect(72,18,15,26);c.fillRect(91,24,13,20);c.fillStyle='#f8fafc';c.fillRect(42,14,26,30);c.fillStyle='#dc2626';c.fillRect(40,11,30,4);c.fillStyle='#0f172a';c.fillRect(51,32,8,12);c.fillStyle='#facc15';c.fillRect(52,19,6,6);c.fillStyle='#306230';c.fillRect(0,44,110,20);c.fillStyle='#cbd5e1';c.fillRect(0,46,110,12);c.fillStyle='#facc15';for(let x=4;x<110;x+=14)c.fillRect(x,51,8,2);drawPixelStudent(c,22,35,0)}['HOME','LIBRARY','TUTOR','SHOP'].forEach(t=>{const el=document.getElementById(`bldg-canvas-${t}`);if(el){const c=el.getContext('2d');c.imageSmoothingEnabled=false;c.clearRect(0,0,el.width,el.height);drawPixelBuilding(c,t,2,0)}});renderMapPlayerSprite()}catch(e){}}function renderMapPlayerSprite(){const p=document.getElementById('map-player-sprite');if(!p)return;const c=p.getContext('2d');c.imageSmoothingEnabled=false;c.clearRect(0,0,p.width,p.height);drawPixelStudent(c,2,0,state.stepCount);p.style.left=`${Math.round((state.playerPos.x/10)*86+3)}%`;p.style.top=`${Math.round((state.playerPos.y/9)*76+4)}%`}
function renderBattleSprites(isExam){
  const p=document.getElementById('player-sprite-canvas'),e=document.getElementById('enemy-sprite-canvas');if(!p||!e)return;
  const pc=p.getContext('2d');pc.imageSmoothingEnabled=false;pc.clearRect(0,0,42,42);pc.save();pc.scale(2,2);drawPixelStudent(pc,4,2,0);pc.restore();
  const ec=e.getContext('2d');ec.imageSmoothingEnabled=false;ec.clearRect(0,0,42,42);ec.save();ec.scale(2,2);
  if(isExam){ec.fillStyle='#0f172a';ec.fillRect(4,1,13,17);ec.fillStyle='#fff';ec.fillRect(5,2,11,15);ec.fillStyle='#dc2626';ec.fillRect(7,4,7,2);ec.fillStyle='#334155';ec.fillRect(7,8,7,1);ec.fillRect(7,11,7,1);ec.fillRect(7,14,5,1)}
  else{ec.fillStyle='#334155';ec.fillRect(6,1,9,5);ec.fillStyle='#fde68a';ec.fillRect(7,4,7,5);ec.fillStyle='#0f172a';ec.fillRect(8,6,2,1);ec.fillRect(11,6,2,1);ec.fillStyle='#7c2d12';ec.fillRect(5,9,11,6);ec.fillStyle='#1e293b';ec.fillRect(6,15,9,4)}
  ec.restore();
}

window.addEventListener('DOMContentLoaded',initAllPixelSprites);setTimeout(initAllPixelSprites,50);function weightedRandomPick(a){const t=a.reduce((s,i)=>s+i.weight,0);let r=Math.random()*t;for(const i of a){if(r<i.weight)return i;r-=i.weight}return a[a.length-1]}function addTag(t,l){state.tags.add(t);state.tagLabels[t]=l;renderTags()}function removeTag(t){state.tags.delete(t);delete state.tagLabels[t];renderTags()}function renderTags(){const r=document.getElementById('tags-ribbon');r.innerHTML='';const h=['ECON_POOR','ECON_MIDDLE','ECON_RICH','STYLE_HELICOPTER','STYLE_LEGACY','STYLE_PRAGMATIC','STYLE_SUPPORTIVE','STYLE_NEGLECT','ENV_CROWDED','ENV_NORMAL','ENV_SPACIOUS','DYN_SIBLING','DYN_SINGLE','DYN_HARMONY'];state.tags.forEach(t=>{if(h.includes(t))return;const s=document.createElement('span');s.className='tag-chip '+(t==='FAMILY_ARCHETYPE'?'bg-tag':(t.startsWith('ACT_')||t.startsWith('GOAL_')||t.startsWith('TAG_')?'act-tag':'state-tag'));s.innerText=state.tagLabels[t]||t;r.appendChild(s)})}
function modifyStats({score=0,will=0,stam=0,hp=0,money=0,happy=0,days=0}){
  if(score>0){
    if(state.stamina>=75&&state.health>=75)score*=1.35;
    else if(state.stamina<25||state.health<25)score*=.40;
    else if(state.stamina<40||state.health<40)score*=.65;
    else score*=.95;
    if(state.tags.has('ENV_SPACIOUS'))score*=1.08;
  }
  if(stam<0&&state.health>=80)stam*=.85;
  if(will<0){if(state.health<35)will*=1.35;if(state.tags.has('ACT_SELF_FUNDED')||state.tags.has('ACT_PARTTIME'))will*=.75}
  state.score=Math.min(35,Math.max(5,Number((state.score+score).toFixed(1))));
  state.willpower=Math.min(100,Math.max(0,Math.round(state.willpower+will)));
  state.stamina=Math.min(100,Math.max(0,Math.round(state.stamina+stam)));
  state.health=Math.min(100,Math.max(0,Math.round(state.health+hp)));
  state.money=Math.max(0,Math.round(state.money+money));
  let hd=happy;
  if(state.stamina<30)hd-=1;if(state.health<35)hd-=1;
  if(state.tags.has('STATE_COLDWAR')&&Math.random()<.5)hd-=1;
  if(state.stamina>=75&&state.health>=75&&state.happiness<88)hd+=1;
  if(state.goal&&state.score>=state.goal.reqScore&&state.happiness<92)hd+=1;
  state.happiness=Math.min(110,Math.max(15,Math.round(state.happiness+hd)));
  if(days>0){
    state.daysLeft=Math.max(0,state.daysLeft-days);
    if(state.stamina<25){state.health=Math.max(5,state.health-Math.ceil(days*.6));addTag('STATE_BURNOUT','⚠️腦閉塞爆煲')}else removeTag('STATE_BURNOUT');
  }
  updateHUD();
}
function checkMonthlyAllowance(){
  let note='';
  while(state.lastAllowanceDay-state.daysLeft>=30&&state.daysLeft>0){
    state.lastAllowanceDay-=30;
    const base=state.family.econ?state.family.econ.allowance:0;
    const mult=state.family.style?state.family.style.allowMult:1;
    let amt=Math.round(base*mult);
    if(state.tags.has('STATE_COLDWAR')&&state.tags.has('STYLE_HELICOPTER'))amt=0;
    if(amt>0){state.money+=amt;note+=` 💰收到定期零用錢 +$${amt}！`}
    else if(base>0&&state.tags.has('STATE_COLDWAR')){note+=' ❄️因家庭冷戰，父母暫停了本月零用錢！'}
  }
  updateHUD();return note;
}
function updateHUD(){
  document.getElementById('hud-day').innerText=`倒數 ${state.daysLeft} 日`;
  let p='階段一：中五暑假';
  if(state.daysLeft<=255&&state.daysLeft>150)p='階段二：中六新學年';
  else if(state.daysLeft<=150&&state.daysLeft>60)p='階段三：Mock 試煉獄';
  else if(state.daysLeft<=60&&state.daysLeft>0)p='階段四：最後衝刺';
  else if(state.daysLeft===0)p='階段五：放榜後部署';
  document.getElementById('hud-phase').innerText=p;
  document.getElementById('hud-goal').innerText=state.goal?`A1:${state.goal.label}(${state.goal.reqScore}分)${state.eappApplied?'+EAPP':''}`:'尚未填報 JUPAS';
  document.getElementById('val-score').innerText=state.score.toFixed(1);document.getElementById('bar-score').style.width=`${(state.score/35)*100}%`;
  document.getElementById('val-will').innerText=`${state.willpower}%`;document.getElementById('bar-will').style.width=`${state.willpower}%`;
  document.getElementById('val-stam').innerText=state.stamina;document.getElementById('bar-stam').style.width=`${state.stamina}%`;document.getElementById('bar-stam').style.background=state.stamina<30?'#ef4444':'#facc15';
  document.getElementById('val-hp').innerText=state.health;document.getElementById('bar-hp').style.width=`${state.health}%`;document.getElementById('bar-hp').style.background=state.health<35?'#ef4444':'#4ade80';
  document.getElementById('val-money').innerText=`$${state.money}`;document.getElementById('bar-money').style.width=`${Math.min(100,(state.money/3000)*100)}%`;
}
function switchView(id){document.querySelectorAll('.view-panel').forEach(p=>p.classList.remove('active'));document.getElementById(id).classList.add('active');state.currentView=id}
function startSetup(){
  sfxConfirm();state.tags.clear();state.tagLabels={};state.usedEvents.clear();state.milestonesDone.clear();state.eventQueue=[];
  state.daysLeft=300;state.lastAllowanceDay=300;state.pastPaperCount=0;state.tutorCount=0;state.jupasSubmitted=false;state.jupasChoices=[];
  state.eappApplied=false;state.eappProgram=null;state.goal=null;state.jupasA1Forced=false;state.playerPos={x:5,y:4};
  state.summerChoice=null;state.hadMentalCrisis=false;state.hadBullyTolerate=false;state.hadPeerDistance=false;state.hadSocialFomo=false;state.hadSiblingCare=false;
  const econ=weightedRandomPick(FAMILY_POOLS.econ),style=weightedRandomPick(FAMILY_POOLS.style),env=weightedRandomPick(FAMILY_POOLS.env),dyn=weightedRandomPick(FAMILY_POOLS.dyn),load=weightedRandomPick(SUBJECT_LOADS);
  state.subjectLoad=load;
  const title=`【${econ.titlePart}・${style.titlePart}】`,narrative=[econ.descPart,style.descPart,env.descPart,dyn.descPart].filter(Boolean).join(' ');
  state.family={econ,style,env,dyn,archetype:{badge:style.badge,title,narrative}};
  state.score=Number(Math.max(10,Math.min(18,13.5+(econ.scoreMod||0)+(load.scoreMod||0))).toFixed(1));
  state.willpower=Math.max(40,Math.min(85,65+(style.willMod||0)+(dyn.willMod||0)));
  state.stamina=Math.max(45,Math.min(85,65+(econ.stamMod||0)+(style.stamMod||0)+(env.stamMod||0)+(dyn.stamMod||0)+(load.stamMod||0)));
  state.health=Math.max(55,Math.min(90,75+(econ.hpMod||0)+(env.hpMod||0)+(dyn.hpMod||0)));
  state.money=econ.initMoney;state.happiness=Math.max(45,Math.min(80,62+econ.happyMod+style.happyMod+env.happyMod+dyn.happyMod));
  [econ.tag,style.tag,env.tag,dyn.tag].forEach(t=>state.tags.add(t));state.tagLabels['FAMILY_ARCHETYPE']=title.replace(/【|】/g,'');state.tags.add('FAMILY_ARCHETYPE');addTag(load.id,`📚${load.name.split('（')[0]}`);
  const allowAmt=Math.round(econ.allowance*style.allowMult);
  document.getElementById('family-archetype-display').innerHTML=`<div><span class="archetype-badge">${style.badge}</span><span class="archetype-prob">入息階層機率：${econ.probLabel}</span></div><div class="archetype-title">${title}</div><div style="font-size:12px;color:#334155;line-height:1.45;margin-bottom:6px">${narrative}</div><div style="background:#e0f2fe;border:1px solid #0284c7;border-radius:4px;padding:5px 7px;font-size:11px;color:#0369a1;font-weight:700">📚 選修：${load.name} ｜ 💰 每30日零用錢：$${allowAmt}</div>`;
  switchView('setup-view');
}
function confirmStartSummer(){
  sfxConfirm();document.getElementById('hud-bar').style.display='flex';document.getElementById('tags-ribbon').style.display='flex';renderTags();updateHUD();
  showEvent({
    title:'☀️ 階段一【中五暑假（45 日）備戰定調】',
    desc:()=>'中五考試結束，迎來 DSE 前最後一個 45 日長暑假！請決定你點樣運用呢 45 日（完成後將直接踏入倒數 255 日・階段二中六新學年）：',
    choices:[
      {text:'⚔️ 魔鬼操卷特訓營（+2.8分, 操卷+2, -24精神, -5健康）',effect:()=>{state.summerChoice='DRILL';state.pastPaperCount+=2;modifyStats({score:2.8,stam:-24,hp:-5,happy:-3,days:45});const n=checkMonthlyAllowance();enterMap(`完成 45 日魔鬼操卷！正式踏入階段二：中六新學年（倒數 255 日）。${n}`)}},
      {text:'💼 暑期兼職儲學費計劃（+$850, +0.3分, -20精神, -4健康）',effect:()=>{state.summerChoice='WORK';addTag('ACT_PARTTIME','💼兼職儲錢');if(state.money+850>=1200)addTag('ACT_SELF_FUNDED','💰經濟獨立底氣');modifyStats({money:850,score:.3,stam:-20,hp:-4,days:45});const n=checkMonthlyAllowance();enterMap(`完成 45 日暑期工儲起學費！正式踏入階段二：中六新學年（倒數 255 日）。${n}`)}},
      {text:'🎨 追夢作品集＋義工體驗營（+1.3分, +8意志, -14精神）',effect:()=>{state.summerChoice='PORTFOLIO';addTag('ACT_PORTFOLIO','📂夢想作品集');modifyStats({score:1.3,will:8,stam:-14,happy:6,days:45});const n=checkMonthlyAllowance();enterMap(`完成作品集與體驗營！正式踏入階段二：中六新學年（倒數 255 日）。${n}`)}},
      {text:'🌴 最後的放飛暑假・全面充電（+0.3分, +25精神, +15健康）',effect:()=>{state.summerChoice='CHILL';modifyStats({score:.3,stam:25,hp:15,happy:7,days:45});const n=checkMonthlyAllowance();enterMap(`養足身心狀態！正式踏入階段二：中六新學年（倒數 255 日）。${n}`)}}
    ]
  });
}
function checkAndRunMilestones(msg){
  if(state.daysLeft<=0){startPokemonExam('DSE');return}
  if(state.daysLeft<=240&&!state.milestonesDone.has('MS_ELECTIVE')){
    state.milestonesDone.add('MS_ELECTIVE');const id=state.subjectLoad?state.subjectLoad.id:'LOAD_2X';
    if(id==='LOAD_3X')showEvent({title:'📌 主線任務【中六開學：3X 選修科去留抉擇】',desc:()=>'升上中六！你原本修讀【3X（三科選修）】，學校容許開學首週申請 Drop 走一科選修以集中溫習核心科目：',choices:[{text:'🔥 保留 3X 全力衝刺：搏最高 Best 5 容錯率（+1.8分, -12精神）',effect:()=>{modifyStats({score:1.8,stam:-12});enterMap('你決定硬食三科選修全力衝刺！')}},{text:'⚖️ 策略性 Drop 1 科轉為 2X：騰出時間專攻核心（+0.8分, +14精神）',effect:()=>{removeTag('LOAD_3X');addTag('LOAD_2X','📚已轉2X');modifyStats({score:.8,stam:14,happy:5});enterMap('成功 Drop 走一科選修後，溫書節奏輕鬆唔少！')}}]});
    else if(id==='LOAD_2X_APL')showEvent({title:'📌 主線任務【中六開學：2X + ApL 應用學習抉擇】',desc:()=>'升上中六！你除兩科選修外仲修讀緊【ApL 應用學習課程】，逢星期六要跨區上課同交專題習作：',choices:[{text:'🛠️ 繼續兼顧 2X + ApL：作選修計分兼加強面試履歷（+1.4分, +6意志, -10精神）',effect:()=>{addTag('ACT_PORTFOLIO','📂ApL實務履歷');modifyStats({score:1.4,will:6,stam:-10,happy:5});enterMap('你堅持完成 ApL 應用學習課程，為升學多添一張王牌！')}},{text:'✂️ 退修 ApL 專注 2X 筆試操卷（+0.7分, +12精神）',effect:()=>{removeTag('LOAD_2X_APL');addTag('LOAD_2X','📚已轉2X');modifyStats({score:.7,stam:12});enterMap('退修 ApL 後，星期六可以留喺自修室專心操卷。')}}]});
    else showEvent({title:'📌 主線任務【中六開學：2X 校本評核 (SBA) 部署】',desc:()=>'升上中六！你原本修讀【2X（兩科選修）】，已達最低選修要求無得再 Drop 科。開學即迎來中英文及選修科 SBA 死線！',choices:[{text:'📝 認真打磨 SBA 報告與作品集（+1.4分, +5意志, -10精神）',effect:()=>{addTag('ACT_PORTFOLIO','📂高分SBA');modifyStats({score:1.4,will:5,stam:-10,happy:4});enterMap('你用心完成 SBA 評核，為公開試打好穩固基礎！')}},{text:'⚡ 快速完成 SBA，全力操練筆試 Past Paper（+1.6分, -12精神）',effect:()=>{modifyStats({score:1.6,stam:-12});enterMap('你高效率完成 SBA 後立即投入歷屆試題操練！')}}]});
    return;
  }
  if(state.daysLeft<=210&&!state.jupasSubmitted){openJupasForm();return}
  if(state.daysLeft<=120&&!state.milestonesDone.has('MS_MOCK')){state.milestonesDone.add('MS_MOCK');startPokemonExam('MOCK');return}
  if(state.daysLeft<=105&&!state.milestonesDone.has('MS_CNY')){
    state.milestonesDone.add('MS_CNY');
    showEvent({
      title:'🧧 主線事件【農曆新年：親戚拜年攻防戰】',
      desc:()=>'大年初二親戚拜年，三姑六婆圍住問：「聽講你今年考 DSE 喎！穩唔穩入三大呀？唔好揀埋啲冷門科呀！」你要點應對？',
      choices:[
        {text:'🚪 拒絕出席拜年，留喺自修室／屋企閉關溫書（$0利是, +1.3分, -8精神）',effect:()=>{
          if(state.tags.has('STYLE_HELICOPTER')&&Math.random()<.7){
            modifyStats({money:150,stam:-18,will:-8,happy:-8});
            nextQueuedEvent('🚨【拒絕失敗】直昇機父母強行拉你去拜年陪笑！被親戚連環追問又無溫到書，僅收 $150 利是。');
          }else{
            const leg=state.tags.has('STYLE_LEGACY');
            modifyStats({score:1.3,stam:-8,will:leg?-6:2,happy:leg?-7:3});
            nextQueuedEvent(leg?'你留喺自修室溫咗半日書，但父母因為你唔畀面親戚而黑面……':'你順利避開拜年應酬，靜靜喺自修室完成咗一份模擬卷！');
          }
        }},
        {text:'😊 得體應酬講好聽說話：「多謝關心，會努力衝刺！」（+$500利是, -14精神）',effect:()=>{modifyStats({money:500,stam:-14,happy:-2});nextQueuedEvent('親戚聽到好順耳，個個派大封利是俾你（+$500），但陪笑應酬成日好攰。')}},
        {text:'🧧 逗完利是即閃：禮貌拜個年即趕去溫書／補習（+$250利是, +0.7分, -6精神）',effect:()=>{modifyStats({money:250,score:.7,stam:-6,happy:1});nextQueuedEvent('你完美掌握逗利是即閃技巧，既袋穩 $250 利是又保住溫書時間！')}},
        {text:'🗣️ 坦白講出自己真正志願（+$100利是, -12精神, -2意志）',effect:()=>{modifyStats({money:100,stam:-12,will:-2,happy:-10});nextQueuedEvent('親戚聽到唔係神科當場皺眉說教「讀呢啲乞食咩！」，令你承受額外壓力。')}}
      ]
    });
    return;
  }
  if(state.daysLeft<=60&&!state.milestonesDone.has('MS_STUDYLEAVE')){
    state.milestonesDone.add('MS_STUDYLEAVE');
    showEvent({title:'📌 主線任務【Study Leave 最後 60 日衝刺定調】',desc:()=>'中六 Last Day 結束，正式進入 Study Leave！距離 DSE 公開試只剩最後 60 日：',choices:[{text:'⚔️ 每日朝九晚十留守自修室最後衝刺（+2.4分, -18精神, -8健康）',effect:()=>{modifyStats({score:2.4,stam:-18,hp:-8,happy:-2});enterMap('你進入全速衝刺狀態，誓要喺最後 60 日追上目標分數！')}},{text:'🧘 保持規律作息＋操卷並重，確保考場最佳狀態（+1.5分, +10健康）',effect:()=>{modifyStats({score:1.5,hp:10,happy:5});enterMap('你穩住自己嘅身心節奏，唔讓自己喺開考前夕病倒。')}}]});
    return;
  }
  const triggered=EVENT_DECK.filter(e=>e.condition()&&Math.random()<(e.id==='EVT_SCHOOL_BULLY'&&state.hadBullyTolerate?.55:e.prob));
  if(triggered.length){state.eventQueue.push(...triggered);nextQueuedEvent(msg)}
  else enterMap(msg);
}
function nextQueuedEvent(fallbackMsg){
  if(state.eventQueue.length){const nxt=state.eventQueue.shift();showEvent(nxt);return}
  if(state.daysLeft<=0)startPokemonExam('DSE');else enterMap(fallbackMsg);
}
function openJupasForm(){
  sfxAlert();const c=document.getElementById('jupas-5-container');c.innerHTML='';
  const opts=JUPAS_PROGRAMS.map(p=>`<option value="${p.id}">[${p.uni}] ${p.name} (約需 ${p.reqScore} 分)</option>`).join('');
  [{id:'A',t:'🔥 Band A（首三志願：A1, A2, A3）',cl:'jupas-band-a'},{id:'B',t:'⚖️ Band B（第四志願：B）',cl:'jupas-band-b'},{id:'C',t:'🛡️ Band C（第五志願：C 保底防線）',cl:'jupas-band-c'}].forEach(b=>{
    const s=document.createElement('div');s.className=`jupas-band-section ${b.cl}`;s.innerHTML=`<div style="font-size:11px;font-weight:900;margin-bottom:4px">${b.t}</div>`;
    JUPAS_SLOTS.filter(x=>x.band===b.id).forEach(sl=>{const r=document.createElement('div');r.className='jupas-row';r.innerHTML=`<label><span>${sl.label}</span><span id="req-badge-${sl.code}">門檻: --</span></label><select id="jupas-sel-${sl.code}" class="jupas-select" onchange="updateJupasPreview()">${opts}</select>`;s.appendChild(r)});
    c.appendChild(s);
  });
  JUPAS_SLOTS.forEach(s=>{const e=document.getElementById(`jupas-sel-${s.code}`);if(e)e.selectedIndex=s.defaultIdx});updateJupasPreview();switchView('jupas-view');
}
function updateJupasPreview(){JUPAS_SLOTS.forEach(s=>{const e=document.getElementById(`jupas-sel-${s.code}`),b=document.getElementById(`req-badge-${s.code}`);if(e&&b){const p=JUPAS_PROGRAMS.find(x=>x.id===e.value);if(p)b.innerText=`門檻: ${p.reqScore}分`}})}
function submitJupasForm(){
  sfxConfirm();
  state.jupasChoices=JUPAS_SLOTS.map(s=>{const e=document.getElementById(`jupas-sel-${s.code}`);return{slot:s.code,program:(e&&JUPAS_PROGRAMS.find(p=>p.id===e.value))||JUPAS_PROGRAMS[15]}});
  state.jupasSubmitted=true;state.goal=state.jupasChoices[0].program||JUPAS_PROGRAMS[15];addTag(`GOAL_${state.goal.category}`,`A1:${state.goal.label}`);updateHUD();
  const es=document.getElementById('eapp-select');es.innerHTML=EAPP_PROGRAMS.map(p=>`<option value="${p.id}">[${p.inst}] ${p.name} (有條件取錄門檻: ${p.reqScore} 分)</option>`).join('');es.selectedIndex=2;
  updateEappPreview();document.getElementById('btn-submit-eapp').disabled=state.money<180;switchView('eapp-view');
}
function updateEappPreview(){const e=document.getElementById('eapp-select'),b=document.getElementById('eapp-req-badge');if(e&&b){const p=EAPP_PROGRAMS.find(x=>x.id===e.value);if(p)b.innerText=`門檻: ${p.reqScore}分`}}
function submitEappChoice(apply){
  sfxConfirm();
  if(apply&&state.money>=180){
    const p=EAPP_PROGRAMS.find(x=>x.id===document.getElementById('eapp-select').value)||EAPP_PROGRAMS[2];
    state.eappApplied=true;state.eappProgram=p;addTag('ACT_EAPP',`📑E-APP:${p.label}`);modifyStats({money:-180,stam:-8,happy:3});updateHUD();
    nextQueuedEvent(`你已報讀 E-APP【${p.inst} ${p.name}】並獲發有條件取錄通知書！`);
  }else{state.eappApplied=false;state.eappProgram=null;addTag('ACT_ALL_IN_JUPAS','⚔️破釜沉舟JUPAS');modifyStats({will:5});nextQueuedEvent('你決定唔報 E-APP，集中全部精力衝刺 JUPAS！')}
}
function startPokemonExam(mode){
  sfxAlert();const isDse=mode==='DSE',startHp=Math.max(25,state.stamina);
  state.battleContext={type:'EXAM',mode,comp:0,playerMaxHp:100,playerHp:startHp,breathCount:0};
  renderBattleSprites(true);
  document.getElementById('enemy-name').innerText=isDse?'DSE 公開試試卷':'校內 Mock 試卷';
  document.getElementById('enemy-lv').innerText='完成度 0%';
  document.getElementById('battle-log').innerText=`【${isDse?'DSE 正式開考':'校內 Mock 開考'}】試卷完成度由 0% 開始累積！請根據平時準備與狀態出招（深呼吸首2次免費，第3次起扣12%完成度）。`;
  updateExamBattleUI();renderExamMoves();switchView('battle-view');
}
function updateExamBattleUI(){
  const ctx=state.battleContext;
  document.getElementById('enemy-hp-bar').style.width=`${ctx.comp}%`;document.getElementById('enemy-hp-bar').style.background='#3b82f6';
  document.getElementById('enemy-hp-text').innerText=`試卷完成度：${ctx.comp}% / 100%`;document.getElementById('enemy-lv').innerText=`完成度 ${ctx.comp}%`;
  document.getElementById('player-hp-bar').style.width=`${ctx.playerHp}%`;document.getElementById('player-hp-text').innerText=`精神耐力：${ctx.playerHp} / 100`;
  document.getElementById('player-battle-stat').innerText=`健康 ${state.health}`;
}
function renderExamMoves(){
  const ctx=state.battleContext,grid=document.getElementById('battle-moves');grid.innerHTML='';
  const hasDrill=state.pastPaperCount>=2,hasSkill=state.tutorCount>=1||state.tags.has('ACT_PORTFOLIO');
  const breathWarn=ctx.breathCount>=2?'⚠️超時-12%完成度':`剩${2-ctx.breathCount}次無懲罰`;
  [
    {name:'📖 操卷底蘊連擊',desc:hasDrill?`已操${state.pastPaperCount}次｜穩定推進`:'⚠️無操卷｜推進極慢',fn:()=>execExamMove('DRILL')},
    {name:'💎 補習神技/作品集',desc:hasSkill?'拆題框架｜高推進':'🤞臨急抱佛腳(50%失手)',fn:()=>execExamMove('SKILL')},
    {name:'🔥 意志背水一戰',desc:(state.health<45||state.stamina<35)?'⚠️狀態差易睇錯題':'高推進｜耗精神',fn:()=>execExamMove('WILL')},
    {name:`🌬️ 深呼吸定神 (${ctx.breathCount})`,desc:`回精神｜${breathWarn}`,fn:()=>execExamMove('BREATH')}
  ].forEach(m=>{
    const b=document.createElement('button');b.className='pkmn-btn';b.style.padding='5px 6px';
    b.innerHTML=`<span class="pkmn-arrow">▶</span><div><div style="font-size:11px">${m.name}</div><div style="font-size:9.5px;color:#64748b">${m.desc}</div></div>`;
    b.onclick=m.fn;grid.appendChild(b);
  });
}
function execExamMove(move){
  const ctx=state.battleContext;if(!ctx||ctx.type!=='EXAM')return;
  const lowCond=state.health<45||state.stamina<35,accPenalty=lowCond?0.22:0;
  let gain=0,stamCost=0,msg='';
  if(move==='DRILL'){
    stamCost=18;
    if(state.pastPaperCount===0){gain=12;msg='⚠️ 平日無操過 Past Paper，對題型生疏，完成度只推進 +12%！'}
    else{gain=Math.min(42,24+state.pastPaperCount*4);msg=`📖 憑藉操卷底蘊順利拆題，試卷完成度 +${gain}%！`}
  }else if(move==='SKILL'){
    stamCost=22;const hasSkill=state.tutorCount>=1||state.tags.has('ACT_PORTFOLIO');
    if(hasSkill){gain=38;msg='💎 補習神技與實戰履歷大派用場，攻克長題目，完成度 +38%！'}
    else if(Math.random()>.5){gain=30;msg='🤞 臨急抱佛腳竟然撞中題路，完成度 +30%！'}
    else{gain=8;msg='❌ 缺乏系統拆題技巧，臨急抱佛腳卡關，完成度只 +8%！'}
  }else if(move==='WILL'){
    stamCost=26;const hitChance=Math.min(.95,Math.max(.45,(state.willpower/100)+.15-accPenalty));
    if(Math.random()<hitChance){gain=44;msg='🔥 咬緊牙關爆發小宇宙，極速完成高分題，完成度 +44%！'}
    else{gain=6;msg='😵 身心疲憊令你睇錯題目要求，白白浪費時間（完成度 +6%）！'}
  }else if(move==='BREATH'){
    ctx.breathCount++;ctx.playerHp=Math.min(100,ctx.playerHp+28);
    if(ctx.breathCount>2){ctx.comp=Math.max(0,ctx.comp-12);msg=`⚠️ 第 ${ctx.breathCount} 次停筆深呼吸！停頓太耐浪費作答時間，完成度倒退 -12%！`}
    else{msg=`🌬️ 深呼吸定神（第 ${ctx.breathCount}/2 次無懲罰），精神耐力回復 +28！`}
    sfxConfirm();updateExamBattleUI();renderExamMoves();document.getElementById('battle-log').innerText=msg;return;
  }
  sfxHit();ctx.comp=Math.min(100,ctx.comp+gain);ctx.playerHp=Math.max(0,ctx.playerHp-stamCost);updateExamBattleUI();renderExamMoves();
  if(ctx.comp>=100){document.getElementById('battle-log').innerText=`${msg}\n🎉 試卷完成度達到 100%，全卷順利作答完畢！`;setTimeout(()=>finishExamResult(),1100)}
  else if(ctx.playerHp<=0){document.getElementById('battle-log').innerText=`${msg}\n⏰ 精神耐力耗盡，收卷鐘聲響起被迫停筆（最終完成度：${ctx.comp}%）！`;setTimeout(()=>finishExamResult(),1200)}
  else{document.getElementById('battle-log').innerText=`${msg}（消耗 ${stamCost} 精神耐力）`}
}
function finishExamResult(){
  const ctx=state.battleContext,isDse=ctx.mode==='DSE',compPct=ctx.comp,compFactor=0.45+0.55*(compPct/100);
  let condFactor=1.0,condNote='身心狀態平穩，正常發揮平日實力。';
  if(state.stamina>=75&&state.health>=75){condFactor=1.08;condNote='🌟 考場上精神飽滿、健康極佳，超水準發揮！'}
  else if(state.stamina<25||state.health<25){condFactor=.75;condNote='🤒 長期爆煲令你喺考場上頭暈眼花，表現大幅失準！'}
  else if(state.stamina<45||state.health<45){condFactor=.88;condNote='😵 精神或健康欠佳影響專注度，出現失誤扣分。'}

  let luckMod=0,luckNote='';
  if(isDse){
    const r=Math.floor(Math.random()*101);
    if(r>=90){luckMod=3.0;luckNote='🍀【考場運氣極佳】作文正中溫習方向，MC 手感爆棚！'}
    else if(r>=65){luckMod=1.5;luckNote='✨【考場頗為順手】試卷題型合乎預期，臨場超額完成！'}
    else if(r>=30){luckMod=0;luckNote='😐【考場運氣平平】試卷難度正常，考出應有水平。'}
    else if(r>=12){luckMod=-1.5;luckNote='🌧️【考場運氣欠佳】遇到較多冷門偏題，發揮受阻。'}
    else{luckMod=-3.0;luckNote='💀【撞正死亡之卷】今年試卷極度刁鑽，全港考生哀嚎！'}
  }
  const finalScore=Math.min(35,Math.max(5,Number((state.score*condFactor*compFactor+luckMod).toFixed(1))));
  state.score=finalScore;updateHUD();
  const compText=compPct>=100?'100%（全卷順利完成，無漏題！）':`${compPct}%（鐘聲響起未做完，按比例扣減分數）`;

  if(!isDse){
    modifyStats({stam:-10,happy:finalScore>=19?4:-2});
    const req=state.goal?state.goal.reqScore:22,gap=(req-finalScore).toFixed(1);
    const comment=gap<=0?`🎉 恭喜！Mock 試成績已達 Band A1【${state.goal?state.goal.label:'目標'}】門檻（${req} 分）！`:`⚠️ 距離 Band A1 門檻（${req} 分）尚差 ${gap} 分，最後 120 日要兼顧操卷同健康！`;
    document.getElementById('event-title').innerText='📊 主線任務【全級校內 Mock 試成績單】';
    document.getElementById('event-desc').innerHTML=`<div class="exam-sheet"><div class="exam-row"><span>📑 試卷完成度：</span><b>${compText}</b></div><div class="exam-row"><span>⚡❤️ 臨場狀態影響：</span><b>${condNote}</b></div><div class="exam-total-box">Mock 試實得成績：Best 5 【${finalScore.toFixed(1)} 分】</div></div>\n${comment}`;
    const box=document.getElementById('event-choices');box.innerHTML='';
    addActionBtn(box,'▶ 收好 Mock 成績單，繼續備戰最後 120 日！',()=>enterMap(`Mock 試取得 ${finalScore.toFixed(1)} 分！距離 DSE 仲有 ${state.daysLeft} 日。`));
    switchView('event-view');
  }else{
    document.getElementById('event-title').innerText='🔔 DSE 公開試結束：放榜成績通知書';
    document.getElementById('event-desc').innerHTML=`<div class="exam-sheet"><div class="exam-row"><span>📑 試卷完成度：</span><b>${compText}</b></div><div class="exam-row"><span>⚡❤️ 臨場狀態影響：</span><b>${condNote}</b></div><div class="exam-row"><span>🎲 考場運氣際遇：</span><b>${luckNote}</b></div><div class="exam-total-box">DSE 最終放榜成績：Best 5 【${finalScore.toFixed(1)} 分】</div></div>`;
    const box=document.getElementById('event-choices');box.innerHTML='';
    addActionBtn(box,'🎓 拎住 DSE 成績單，進入【階段五：放榜後部署】！',()=>startStage5Deployment(finalScore));
    switchView('event-view');
  }
}
function enterMap(msg){switchView('map-view');if(msg)document.getElementById('map-dialog').innerText=msg;initAllPixelSprites();renderQuickActions()}function clickBuildingSpot(id){const b=BUILDINGS.find(i=>i.id===id);if(!b)return;state.playerPos={x:b.x,y:b.y===2?3:6};state.stepCount++;renderMapPlayerSprite();interactBuilding(b)}function renderQuickActions(){const c=document.getElementById('map-quick-actions');if(!c)return;c.innerHTML='';BUILDINGS.forEach(b=>{const btn=document.createElement('button');btn.className='pkmn-btn';btn.style.padding='6px 7px';btn.innerHTML=`<span class="pkmn-arrow">▶</span><span>前往 ${b.name}</span>`;btn.onclick=()=>clickBuildingSpot(b.id);c.appendChild(btn)})}function movePlayer(dx,dy){if(state.currentView!=='map-view')return;sfxSelect();state.playerPos.x=Math.max(0,Math.min(10,state.playerPos.x+dx));state.playerPos.y=Math.max(0,Math.min(9,state.playerPos.y+dy));state.stepCount++;renderMapPlayerSprite();renderQuickActions();const near=BUILDINGS.find(b=>Math.abs(b.x-state.playerPos.x)<=1&&Math.abs(b.y-state.playerPos.y)<=1);document.getElementById('map-dialog').innerText=near?`【${near.name}】${near.desc}（按 A 掣進入）`:'點擊建築或按下方地點按鈕規劃備戰！'}function handleBtnA(){if(state.currentView==='title-view')startSetup();else if(state.currentView==='setup-view')confirmStartSummer();else if(state.currentView==='map-view'){const near=BUILDINGS.find(b=>Math.abs(b.x-state.playerPos.x)<=1&&Math.abs(b.y-state.playerPos.y)<=1);if(near)interactBuilding(near)}}function handleBtnB(){if(state.currentView==='map-view'){sfxSelect();renderQuickActions();document.getElementById('map-dialog').innerText=state.goal?`目前 A1 志願：${state.goal.uni} ${state.goal.name} (門檻 ${state.goal.reqScore} 分)`:'尚未到達中六 JUPAS 填報期'}}
function interactBuilding(b){
  sfxConfirm();const d=document.getElementById('map-dialog'),a=document.getElementById('map-quick-actions');a.innerHTML='';
  if(b.id==='HOME'){
    d.innerText=`回到【屋企】(${state.family.archetype.title})。(消耗 15 日)`;
    addActionBtn(a,'🛌 準時瞓覺休息 (+25精神, +12健康)',()=>executeTurn({stam:25,hp:12,happy:4,days:15},'你好好瞓咗幾晚好覺，精神同免疫力穩步回升。'));
    const hs=state.tags.has('ENV_CROWDED')?.55:1.05;
    addActionBtn(a,`📖 在家溫書 (+${hs}分, -18精神${state.tags.has('ENV_CROWDED')?'｜⚠️太嘈':''})`,()=>executeTurn({score:hs,stam:-18,happy:state.tags.has('ENV_CROWDED')?-2:0,days:15},'你喺書檯溫習，完成咗一輪複習進度。'));
  }else if(b.id==='LIBRARY'){
    d.innerText=`來到【公共圖書館自修室】(已操卷 ${state.pastPaperCount} 次)。(消耗 15 日)`;
    addActionBtn(a,'📝 專注操 Past Paper (+1.75分, -20精神, -3健康)',()=>{state.pastPaperCount++;executeTurn({score:1.75,stam:-20,hp:-3,days:15},'你連續操咗幾份歷屆試題，考場拆題手感大增！')});
    addActionBtn(a,'🎨 整理夢想作品集/課外閱讀 (+5意志, -12精神)',()=>{addTag('ACT_PORTFOLIO','📂夢想作品集');executeTurn({will:5,stam:-12,happy:5,days:15},'你抽時間打磨自己真正熱愛嘅領域，內心好踏實！')});
  }else if(b.id==='TUTOR'){
    d.innerText='來到【補習社】。(消耗 15 日)';
    addActionBtn(a,'💎 報讀精讀班 (-$450, +2.4分, -15精神)',()=>{state.tutorCount++;state.pastPaperCount++;if(state.tags.has('ECON_POOR')&&!state.tags.has('ACT_PARTTIME'))addTag('ACT_TUTOR_DEBT','💸使屋企錢補習');executeTurn({money:-450,score:2.4,stam:-15,days:15},'補習天王嘅拆題框架令你分數大幅躍升！')},state.money<450);
    addActionBtn(a,'👀 拎免費試題冊 (+0.85分, -10精神)',()=>executeTurn({score:.85,stam:-10,days:15},'你拎咗份免費試題冊返去自己研究。'));
  }else if(b.id==='SHOP'){
    d.innerText='來到【便利店與快餐店】。(消耗 15 日)';
    addActionBtn(a,'☕ 飲齋啡通宵溫書 (-$60, +1.35分, +10精神, -12健康)',()=>executeTurn({money:-60,score:1.35,stam:10,hp:-12,happy:-1,days:15},'齋啡頂住眼瞓，但心跳加速、胃部隱隱作痛……'),state.money<60);
    addActionBtn(a,'🍲 食營養正餐 (-$120, +16健康, +10精神)',()=>executeTurn({money:-120,hp:16,stam:10,happy:4,days:15},'食返餐熱辣辣有營養嘅正餐，身體舒服唔少。'),state.money<120);
    addActionBtn(a,'🍔 打兼職賺取學費 (+$550, -20精神, -4健康)',()=>{addTag('ACT_PARTTIME','💼兼職儲錢');if(state.money+550>=1200)addTag('ACT_SELF_FUNDED','💰經濟獨立底氣');executeTurn({money:550,stam:-20,hp:-4,days:15},'銀包多咗靠自己賺返嚟嘅錢，底氣大增！')});
  }
  addActionBtn(a,'🔙 返回地圖',()=>enterMap('返到街頭，繼續規劃你嘅 300 日！'));
}
function addActionBtn(p,t,fn,dis=false){const b=document.createElement('button');b.className='pkmn-btn';b.style.fontSize='11px';b.style.padding='5px 6px';b.disabled=dis;b.innerHTML=`<span class="pkmn-arrow">▶</span><span>${t}</span>`;b.onclick=fn;p.appendChild(b)}
function executeTurn(delta,txt){
  sfxConfirm();modifyStats(delta);
  const allowNote=checkMonthlyAllowance();
  if(state.health<=20&&state.daysLeft>0){
    sfxAlert();modifyStats({days:15,money:-300,hp:25,stam:-10,happy:-5});checkMonthlyAllowance();
    checkAndRunMilestones('🚨【突發病倒入院】長期熬夜爆煲令你發高燒！強制休息15日兼使咗$300醫藥費。');return;
  }
  if(state.stamina<=20&&state.daysLeft>0){
    sfxAlert();state.hadMentalCrisis=true;addTag('STATE_CRISIS','💔曾壓力爆煲');
    modifyStats({days:15,stam:28,hp:-5,happy:-6});checkMonthlyAllowance();
    checkAndRunMilestones('💔【情緒崩潰・壓力爆煲】長期高壓令你手震失眠完全睇唔入書，強制停擺休養15日平復情緒……');return;
  }
  checkAndRunMilestones(txt+allowNote);
}
function showEvent(evt){
  sfxAlert();document.getElementById('event-title').innerText=evt.title;document.getElementById('event-desc').innerText=typeof evt.desc==='function'?evt.desc():evt.desc;
  const b=document.getElementById('event-choices');b.innerHTML='';
  evt.choices.forEach(c=>{const lk=(c.reqTag&&!state.tags.has(c.reqTag))||(c.reqMoney&&state.money<c.reqMoney)||(c.reqWill&&state.willpower<c.reqWill),btn=document.createElement('button');btn.className='pkmn-btn';btn.disabled=lk;btn.innerHTML=`<span class="pkmn-arrow">▶</span><div>${typeof c.text==='function'?c.text():c.text}${lk?' <span style="color:#dc2626;font-size:10px">(條件未足)</span>':''}</div>`;btn.onclick=()=>c.effect();b.appendChild(btn)});
  switchView('event-view');
}
function startStage5Deployment(finalScore){
  if(!state.goal)state.goal=JUPAS_PROGRAMS[15];
  if(state.jupasA1Forced){finalizeEnding(finalScore>=24?'HIGH_SCORE_PUPPET':'ONE_POINT_REGRET',null);return}
  const matched=state.jupasChoices.find(c=>c.program&&finalScore>=c.program.reqScore);
  const reqA1=state.goal.reqScore,isA1Enough=finalScore>=reqA1,isA1Near=finalScore>=reqA1-1.5&&finalScore<reqA1;

  if(isA1Enough&&!state.tags.has('STYLE_NEGLECT')&&state.goal.category!=='PRESTIGE'&&(state.tags.has('STYLE_HELICOPTER')||state.tags.has('STYLE_LEGACY')||state.willpower<65)){
    state.battleContext={type:'PARENT',enemyMaxHp:100,enemyHp:100,playerMaxHp:100,playerHp:Math.max(20,state.willpower)};
    renderBattleSprites(false);
    document.getElementById('enemy-name').innerText='父母游說攻勢';document.getElementById('enemy-lv').innerText='改選截止前 1 小時';
    document.getElementById('enemy-hp-bar').style.background='#22c55e';
    document.getElementById('battle-log').innerText=`【放榜日】你考獲 ${finalScore} 分（夠入 Band A1【${state.goal.uni} ${state.goal.name}】！），但屋企人湧過嚟：「考咁高分唔好浪費，改揀穩定專科啦！」（綜合說服成功率：${calcParentPersuadeChance()}%）`;
    updateParentBattleBars();
    const g=document.getElementById('battle-moves');g.innerHTML='';
    [
      {name:'📊 理性數據分析',desc:'以高分實力說服',fn:()=>parentAttack(Math.round(32+Math.max(0,(state.score-reqA1)*8)),'你拎出成績單冷靜分析前景！')},
      {name:'💰 經濟獨立宣言',desc:state.tags.has('ACT_SELF_FUNDED')?'威力暴增！':'底氣不足',fn:()=>parentAttack(state.tags.has('ACT_SELF_FUNDED')?65:22,state.tags.has('ACT_SELF_FUNDED')?'「我有自己賺返嚟嘅積蓄交學費！」父母頓時無言！':'銀包底氣不足，氣勢弱咗一截。')},
      {name:'❤️ 誠懇溝通承諾',desc:'緩和家庭冷戰',fn:()=>{modifyStats({happy:8});parentAttack(28,'你承諾為自己選擇負全責，父母態度軟化。')}},
      {name:'🏳️ 妥協改報專科',desc:'放棄本命科',fn:()=>{modifyStats({will:-50,happy:-18});finalizeEnding('HIGH_SCORE_PUPPET',null)}}
    ].forEach(m=>{const b=document.createElement('button');b.className='pkmn-btn';b.style.padding='6px';b.innerHTML=`<span class="pkmn-arrow">▶</span><div><div style="font-size:11.5px">${m.name}</div><div style="font-size:10px;color:#64748b">${m.desc}</div></div>`;b.onclick=m.fn;g.appendChild(b)});
    switchView('battle-view');return;
  }

  const eapp=state.eappProgram,eappMet=state.eappApplied&&eapp&&finalScore>=eapp.reqScore;
  const neglectNote=state.tags.has('STYLE_NEGLECT')?'\n（屋企依然一片寂靜，父母完全無過問放榜成績，一切由你自己拍板。）':'';
  const eappNote=state.eappApplied&&eapp?(eappMet?`\n📑【E-APP】預先報讀嘅【${eapp.inst} ${eapp.name}】已達標（需 ${eapp.reqScore} 分）正式取錄！`:`\n📑【E-APP】未達【${eapp.inst} ${eapp.name}】有條件取錄門檻（需 ${eapp.reqScore} 分）。`):'';
  const ch=[];
  if(isA1Enough){
    ch.push({text:`🔥 鎖定 Band A1【${state.goal.uni} ${state.goal.name}】，無悔迎接大學生活！`,effect:()=>finalizeEnding('KEEP_DREAM',state.goal)});
    if(state.tags.has('ECON_POOR'))ch.push({text:'😔 為減輕基層家庭負擔，主動改報有津貼/易搵工專科',effect:()=>finalizeEnding('REALITY_COMPROMISE',null)});
  }else{
    if(isA1Near&&(state.tags.has('ACT_PORTFOLIO')||state.tags.has('STATE_MENTOR')))ch.push({text:`🌟 憑作品集/老師推薦信，死守 Band A1【${state.goal.label}】博面試奇蹟翻盤！`,effect:()=>finalizeEnding('MIRACLE_WIN',state.goal)});
    if(matched)ch.push({text:`⚖️ 接受 JUPAS 派彩：入讀【${matched.slot}：${matched.program.uni} ${matched.program.name}】`,effect:()=>finalizeEnding(matched.slot.startsWith('A')||matched.slot==='B'?'SMART_PIVOT':'BAND_C_SAFE',matched.program)});
    if(eappMet)ch.push({text:`📑 確認 E-APP Offer：入讀【${eapp.inst} ${eapp.name}】！`,effect:()=>finalizeEnding(eapp.type==='SELF_DEGREE'?'EAPP_DEGREE_WIN':'EAPP_HD_WIN',eapp)});
    if(isA1Near)ch.push({text:'🎲 唔肯改 Choice 死守 A1 博收生跌分（高風險！）',effect:()=>finalizeEnding(Math.random()>.65?'MIRACLE_WIN':'ONE_POINT_REGRET',state.goal)});
    if(!eappMet)ch.push({text:'🏃 放榜日 Walk-in 報讀 Asso / HD 準備駁上 U',effect:()=>finalizeEnding('ASSO_FIGHTER',null)});
    ch.push({text:'🔄 決定下年 Retake 再跑一次 300 日！',effect:()=>finalizeEnding('RETAKE',null)});
    if(state.tags.has('ACT_PARTTIME')&&state.tags.has('ACT_PORTFOLIO'))ch.push({text:'🚀 放棄傳統升學，拎住兼職積蓄同作品集直接投身社會學藝！',effect:()=>finalizeEnding('ALT_PATH',null)});
  }
  showEvent({title:`🎓 階段五：放榜日部署（實得：${finalScore} 分｜A1門檻：${reqA1} 分）`,desc:()=>`DSE 放榜結果揭曉，你最終取得 Best 5 【${finalScore} 分】。\n${isA1Enough?`恭喜達到 Band A1【${state.goal.uni} ${state.goal.name}】收生門檻！`:(matched?`Band A1 未達線，但分數達到【${matched.slot}：${matched.program.uni} ${matched.program.name}】！`:'5 個 JUPAS 志願全數未達線。')}${neglectNote}${eappNote}`,choices:ch});
}
function parentAttack(dmg,msg){
  sfxHit();const c=state.battleContext;c.enemyHp=Math.max(0,c.enemyHp-dmg);updateParentBattleBars();
  if(c.enemyHp<=0){document.getElementById('battle-log').innerText=`${msg}\n你成功說服屋企人，守住咗自己嘅 JUPAS 選擇！`;setTimeout(()=>finalizeEnding('KEEP_DREAM',state.goal),1300);return}
  setTimeout(()=>{let e=26+(state.tags.has('ACT_TUTOR_DEBT')?12:0)+(state.health<40?10:0);c.playerHp=Math.max(0,c.playerHp-e);state.willpower=c.playerHp;updateHUD();updateParentBattleBars();document.getElementById('game-screen').classList.add('shake-anim');setTimeout(()=>document.getElementById('game-screen').classList.remove('shake-anim'),350);document.getElementById('battle-log').innerText=`${msg}\n父母發動勸說攻勢，動搖你 ${e} 點意志！`;if(c.playerHp<=0){document.getElementById('battle-log').innerText='❌【反對無效】意志力被擊潰，被迫將 Band A1 改為穩定專科……';modifyStats({happy:-16});setTimeout(()=>finalizeEnding('HIGH_SCORE_PUPPET',null),1300)}},400);
}
function updateParentBattleBars(){const c=state.battleContext;document.getElementById('enemy-hp-bar').style.width=`${c.enemyHp}%`;document.getElementById('enemy-hp-text').innerText=`${c.enemyHp} / 100`;document.getElementById('player-hp-bar').style.width=`${c.playerHp}%`;document.getElementById('player-hp-text').innerText=`${c.playerHp} / 100`;document.getElementById('player-battle-stat').innerText=`意志 ${c.playerHp}%`}
function finalizeEnding(code,prog){
  sfxConfirm();
  const extra=(state.tags.has('STATE_COLDWAR')?'\n⚠️【現實代價】雖然守住選擇，但與家人關係仍處於冷戰修復期。':'')+(state.tags.has('STYLE_NEGLECT')?'\n🌫️【孤身成長】整個 300 日屋企人始終不聞不問，呢張成績單完全係你孤軍作戰嘅見證。':'');
  const pn=prog?`【${prog.uni||prog.inst} ${prog.name}】`:'';
  const E={
    KEEP_DREAM:{admScore:100,tier:'HIGH',title:'【無悔追夢者】True Ending',hDelta:12,summary:`你最終考獲 ${state.score.toFixed(1)} 分，成功入讀 Band A1 首選${pn}！你用實力證明咗自己，無向任何外界壓力低頭。${extra}`},
    MIRACLE_WIN:{admScore:100,tier:'HIGH',title:'【逆轉奇蹟者】Miracle Ending',hDelta:14,summary:`雖然筆試分數差少少，但憑住作品集與堅持，你成功喺面試/派彩中奇蹟翻盤入讀${pn}！${extra}`},
    SMART_PIVOT:{admScore:85,tier:'HIGH',title:'【務實平衡家】Good Ending',hDelta:6,summary:`雖然與 Band A1 擦身而過，但憑住審慎排陣，你順利獲派${pn}，喺現實與理想之間搵到平衡點！${extra}`},
    EAPP_DEGREE_WIN:{admScore:85,tier:'HIGH',title:'【未雨綢繆・自資學位生】',hDelta:5,summary:`多得你中六時透過 E-APP 預先報讀並取得 Conditional Offer，放榜日順利入讀${pn}！${extra}`},
    EAPP_HD_WIN:{admScore:55,tier:'MID',title:'【有備無患・副學位先鋒】',hDelta:3,summary:`幸好你早前已透過 E-APP 鎖定${pn}學額，放榜日無需四處奔波 Walk-in，穩步準備兩年後駁上心儀大學！${extra}`},
    BAND_C_SAFE:{admScore:70,tier:'MID',title:'【安全網著陸者】',hDelta:2,summary:`幸好你喺 Band C 預留咗穩陣防線，最終成功獲派${pn}，穩穩陣陣踏入大學門檻！${extra}`},
    HIGH_SCORE_PUPPET:{admScore:60,tier:'PUPPET',title:'【高分傀儡 / 妥協的優等生】',hDelta:-15,summary:`你考到 ${state.score.toFixed(1)} 分高分，卻喺屋企人層層施壓下被迫改讀咗穩定賺錢但毫無興趣嘅專科。你贏咗場考試，卻輸咗自己嘅選擇權。`},
    REALITY_COMPROMISE:{admScore:60,tier:'MID',title:'【向現實低頭的強者】',hDelta:-6,summary:'面對基層家庭嘅現實重擔，你主動選擇咗更快能養家嘅務實學科。呢個選擇無對錯，只係成長嘅重量。'},
    ASSO_FIGHTER:{admScore:50,tier:'LOW',title:'【不屈迂迴戰士】',hDelta:2,summary:`你拒絕向唔鍾意嘅水泡科妥協，果斷選擇副學士/高級文憑路線，準備用兩年時間再戰大學門檻！${extra}`},
    ONE_POINT_REGRET:{admScore:35,tier:'LOW',title:'【飲恨差一分的旅人】',hDelta:-12,summary:`放榜結果未如理想，你跌入咗原本無乜興趣嘅學科，喺迷茫中摸索大學新生活。${extra}`},
    RETAKE:{admScore:35,tier:'LOW',title:'【熱血 Retaker】',hDelta:-5,summary:'呢 300 日令你睇清弱點，你決定再給自己一次機會，下年重新再跑過！'},
    ALT_PATH:{admScore:72,tier:'MID',title:'【條條大路通羅馬】隱藏結局',hDelta:10,summary:'你跳出傳統公開試分數框架，拎住兼職積蓄同作品集直接投身社會學藝，開闢出非一般賽道！'}
  };
  const r=E[code]||E.ONE_POINT_REGRET;

  const baseHappy=Math.min(115,Math.max(15,state.happiness+(r.hDelta||0)));
  const bodyPct=Math.round((0.40+0.60*((state.health+state.stamina)/200))*100);
  const willPct=Math.round((0.50+0.50*(state.willpower/100))*100);
  const crisisMult=state.hadMentalCrisis?0.75:1.0;
  const h=Math.min(100,Math.max(5,Math.round(baseHappy*(bodyPct/100)*(willPct/100)*crisisMult)));
  state.happiness=h;

  const totalBalance=(r.admScore*0.5)+(h*0.5);
  let finalRank='D RANK';
  if(totalBalance>=85)finalRank='S RANK';
  else if(totalBalance>=72)finalRank='A RANK';
  else if(totalBalance>=58)finalRank='B RANK';
  else if(totalBalance>=45)finalRank='C RANK';

  let tierText='🌤️ 有笑有淚',tierBg='#2563eb';
  if(h>=72){tierText='✨ 內心豐盈';tierBg='#16a34a'}
  else if(h<48){tierText='🥀 身心透支';tierBg='#dc2626'}

  document.getElementById('end-crisis-badge-slot').innerHTML=state.hadMentalCrisis?'<div class="crisis-badge">⚠️ 曾觸發壓力爆煲（快樂折舊 ×75%）</div>':'';
  document.getElementById('end-psy-bars').innerHTML=`<div class="psy-bar-card"><span>💖 300日底蘊</span><b>${Math.min(100,baseHappy)}%</b></div><div class="psy-bar-card"><span>⚡❤️ 身心係數</span><b>${bodyPct}%</b></div><div class="psy-bar-card"><span>🔥 意志保留</span><b>${willPct}%</b></div>`;

  const causes=[];
  if(state.hadMentalCrisis)causes.push('備戰期間曾出現嚴重壓力爆煲，留下難以抹去的心理消耗');
  if(state.stamina<50||state.health<50)causes.push('長期透支嘅身體同緊繃神經令你仲未真正放鬆');
  if(state.willpower<50)causes.push('將選擇權交咗俾人嘅遺憾仍留喺心底');
  if(state.tags.has('STATE_COLDWAR')||state.tags.has('STYLE_NEGLECT'))causes.push('家庭關係嘅高壓或沉默少咗一份應有溫度');
  const causeLine=causes.length?`🔍 狀態拆解：${causes.join('；')}。`:'🔍 狀態拆解：你喺操卷與休息之間守住咗自己嘅節奏，亦無向外界眼光低頭。';

  let coreMsg='';
  if(r.tier==='HIGH'&&h>=70)coreMsg='🏆【真正的圓滿】你唔單止去到想去嘅地方，仲完整帶住健康與初心抵達終點——追夢唔一定要用燃燒生命去換。';
  else if(r.tier==='HIGH'&&h<50)coreMsg='🥀【傷痕累累的勝利者】恭喜攞到理想入場券，但 DSE 唔應該係一場「用健康與快樂換分數」嘅交易，入大學後請先好好療傷。';
  else if(r.tier==='PUPPET')coreMsg='🎭【黃金籠裡的優等生】成績單滿足咗所有人期待，唯獨漏低咗你自己；將來有機會，記得為真正鍾意嘅事物留返一個角落。';
  else if((r.tier==='LOW'||r.tier==='MID')&&h>=55)coreMsg='🌤️【無愧於心的追風者】今次分數或未直達首選大門，但你無喺壓力下崩潰；一次公開試定義唔到你嘅價值，保持韌性繼續前行！';
  else coreMsg='🌱【走過風雨的考生】呢 300 日嘅壓力與掙扎已經過去，無論結果如何，撐到呢一步嘅你已經好叻，放榜後請先好好擁抱自己。';

  const fixedLine='學友社 2026 年調查顯示，<b>DSE 考生平均壓力達 7.1/10 分</b>，<b>自我期望（7.5 分）成最大壓力源</b>；<b>逾 80% 考生身心疲累</b>、<b>僅 30.2% 睡眠充足</b>，且 <b>83.5% 甚少求助</b>——無論結果如何，請記得適時休息與傾訴。';

  const pool=[];
  if(state.hadBullyTolerate)pool.push({sev:95,txt:'OECD《學生能力國際評估計劃》（PISA）香港報告顯示，<b>約 22% 香港中學生曾遭受校園欺凌</b>，且 <b>逾六成初時選擇啞忍</b>——遇到欺凌時尋求師長與社工協助並唔軟弱。'});
  if(r.tier==='PUPPET'||state.tags.has('STYLE_HELICOPTER')||state.tags.has('STYLE_LEGACY'))pool.push({sev:88,txt:'學友社調查指出，<b>近 45% 考生承受來自家長的壓力</b>（當中<b>約 30% 屬負面壓力</b>），在家人期望與自我選擇之間尋找出口是許多人的共同課題。'});
  if(state.tags.has('ECON_POOR')||code==='REALITY_COMPROMISE')pool.push({sev:84,txt:'青年新世界調查顯示，<b>逾 32.6% 基層 DSE 考生</b>（低收入家庭更<b>近 60%</b>）直言<b>升學出路受家庭經濟條件限制</b>，能靠自己走到這一步已非常不容易。'});
  if(state.hadSiblingCare)pool.push({sev:80,txt:'香港社區組織協會（SoCO）年輕照顧者調查顯示，雙職及基層家庭中<b>逾三成中學生需定期分擔照顧弟妹責任</b>，在家庭角色與個人備試之間<b>兩頭兼顧格外吃力</b>。'});
  if(state.hadPeerDistance)pool.push({sev:76,txt:'香港青年協會及浸信會愛羣社會服務處調查指出，<b>約四成中學生曾感到與朋輩疏離或缺乏陪伴</b>，高壓備試期間獨來獨往更易累積孤獨感，偶爾與戰友互相打氣亦是重要支援。'});
  if(state.hadSocialFomo)pool.push({sev:72,txt:'香港青年協會調查顯示，<b>約 42% 香港青少年</b>在社交媒體看到同齡人動態後會產生<b>比較與焦慮感</b>——每個人都有自己的溫書節奏，唔需要用別人的時間表懲罰自己。'});
  if(state.tags.has('STYLE_NEGLECT')&&!state.tags.has('STATE_MENTOR'))pool.push({sev:70,txt:'學友社 2026 年調查顯示，<b>高達 83.5% 考生甚少尋求輔導機構協助</b>、<b>72.7% 甚少向老師傾訴</b>（經常找輔導機構及老師的<b>僅佔 1.8% 及 3.4%</b>）——遇到壓力時搵人傾訴其實並唔軟弱。'});
  if(r.tier==='LOW'||r.tier==='MID')pool.push({sev:68,txt:'2026 年 JUPAS 聯招處數據顯示，全港<b>僅約 34.3% 申請人獲派八大及都大等資助課程</b>（<b>逾七成未能直入心儀 Band A</b>），但浸大國際學院 2025 年<b>副學士升學率高達 91.5%</b>（全港每年亦有 <b>5,000 個資助銜接學額</b>），條條大路皆可通往理想。'});
  if(state.hadMentalCrisis||h<55)pool.push({sev:65,txt:'學友社 2026 年調查及衞生署 2026 年報告指出，<b>自我期望（7.5 分）已成最大壓力源</b>，同時<b>逾 70% 中學生每天睡眠不足 8 小時</b>、小童群益會調查亦指 <b>15 至 17 歲高中生快樂評分跌至 6.61 分（全組最低）</b>，記得保重身體。'});

  pool.sort((a,b)=>b.sev-a.sev);
  const topMatches=pool.slice(0,3).map(i=>`• ${i.txt}`);
  if(!topMatches.length)topMatches.push('• 學友社 2026 年調查顯示，<b>逾 80% 考生備試期間身心疲累</b>、<b>僅 30.2% 睡眠充足</b>，而你在這 300 日同時守住了學業目標與身心健康，非常難得！');

  document.getElementById('end-rank').innerText=finalRank;
  document.getElementById('end-title').innerText=r.title;
  document.getElementById('end-summary').innerText=r.summary;
  document.getElementById('end-happy-val').innerText=`${h}%`;
  const tierEl=document.getElementById('end-happy-tier');tierEl.innerText=tierText;tierEl.style.background=tierBg;
  document.getElementById('end-happy-desc').innerText=`${coreMsg}\n${causeLine}`;
  document.getElementById('end-reality-fixed').innerHTML=fixedLine;
  document.getElementById('end-reality-match').innerHTML=topMatches.join('<br><br>');
  switchView('ending-view');
}
function resetGame(){sfxSelect();document.getElementById('hud-bar').style.display='none';document.getElementById('tags-ribbon').style.display='none';switchView('title-view')}
window.addEventListener('keydown',e=>{if(e.key==='ArrowUp'||e.key==='w')movePlayer(0,-1);else if(e.key==='ArrowDown'||e.key==='s')movePlayer(0,1);else if(e.key==='ArrowLeft'||e.key==='a')movePlayer(-1,0);else if(e.key==='ArrowRight'||e.key==='d')movePlayer(1,0);else if(e.key==='Enter'||e.key===' ')handleBtnA()});


