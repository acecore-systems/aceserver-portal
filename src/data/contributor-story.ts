import type { Locale } from '../i18n/config'

interface ContributorProfile {
  id: string
  name: string
  month: string
  source: string
  sourceKind?: 'recording'
  playerName: string
  image: string
}

const boatRaceAnnouncement =
  'https://discord.com/channels/737538781024092170/774152638450237460/970291030152847390'

const winterSnowballRecording =
  'https://www.youtube.com/watch?v=HFN7eY1vd1s&t=5874s'

export const contributorProfiles = [
  {
    id: 'chatBridge',
    name: 'あすたん',
    month: '2025-11',
    source:
      'https://discord.com/channels/737538781024092170/774152638450237460/1437973211961622670',
    // https://asv-wiki.acecore.net/article/asutan-kingdom/
    // Java profile base and outer face, 2026-11-21.
    playerName: 'asutarisucu',
    image: '/uploads/contributors/asutarisucu.png',
  },
  {
    id: 'raceAnnounce',
    name: 'キツネコ',
    month: '2022-05',
    source: boatRaceAnnouncement,
    // https://mc-map-main.acecore.net/tiles/faces/8x8/KITUNEKO0605.png
    playerName: 'KITUNEKO0605',
    image: '/uploads/contributors/kituneko0605.png',
  },
  {
    id: 'discordRoles',
    name: 'Merutak',
    month: '2026-02',
    source:
      'https://discord.com/channels/737538781024092170/774152638450237460/1477293143773810822',
    // https://mc-map-main.acecore.net/tiles/faces/8x8/Merutak.png
    playerName: 'Merutak',
    image: '/uploads/contributors/merutak.png',
  },
  {
    id: 'technicalLecture',
    name: 'sekisei',
    month: '2026-07',
    source:
      'https://discord.com/channels/737538781024092170/774152638450237460/1532641413500633108',
    // https://mc-map-main.acecore.net/tiles/faces/8x8/sekisei0077.png
    playerName: 'sekisei0077',
    image: '/uploads/contributors/sekisei0077.png',
  },
  {
    id: 'summerStall',
    name: '枝豆',
    month: '2022-08',
    source:
      'https://discord.com/channels/737538781024092170/779569416438415421/1010359403259641856',
    // Java profile base and outer face, 2026-11-22.
    playerName: 'edamameRex_java',
    image: '/uploads/contributors/edamamerex_java.png',
  },
  {
    id: 'dungeonFloors',
    name: 'Moon_666',
    month: '2023-05',
    source:
      'https://discord.com/channels/737538781024092170/737538781024092173/1103975924241813525',
    // https://mc-map-main.acecore.net/tiles/faces/8x8/Moon_666.png
    playerName: 'Moon_666',
    image: '/uploads/contributors/moon_666.png',
  },
  {
    id: 'monorailLoop',
    name: 'タケ',
    month: '2023-07',
    source:
      'https://discord.com/channels/737538781024092170/779569416438415421/1132502826476634202',
    // https://mc-map-main.acecore.net/tiles/faces/8x8/Take_no_niwa.png
    playerName: 'Take_no_niwa',
    image: '/uploads/contributors/take_no_niwa.png',
  },
  {
    id: 'pvpRecruitment',
    name: 'いぬねこ',
    month: '2023-07',
    source:
      'https://discord.com/channels/737538781024092170/737538781024092173/1124916858911477760',
    // https://mc-map-main.acecore.net/tiles/faces/8x8/inuneko7777.png
    playerName: 'inuneko7777',
    image: '/uploads/contributors/inuneko7777.png',
  },
  {
    id: 'potatoChallenge',
    name: 'BURAKI_UTALOVE_',
    month: '2023-09',
    source:
      'https://discord.com/channels/737538781024092170/737538781024092173/1149355639764688897',
    // https://mc-map-main.acecore.net/tiles/faces/8x8/BURAKI_UTALOVE_.png
    playerName: 'BURAKI_UTALOVE_',
    image: '/uploads/contributors/buraki_utalove.png',
  },
  {
    id: 'parkArchive',
    name: 'SPdari',
    month: '2022-06',
    source:
      'https://discord.com/channels/737538781024092170/981561783707906118/982174520121110560',
    // Java profile base and outer face, 2026-11-29.
    playerName: 'SPdari',
    image: '/uploads/contributors/spdari.png',
  },
  {
    id: 'filmingMap',
    name: 'nnn_percent',
    month: '2023-03',
    source:
      'https://discord.com/channels/737538781024092170/1087649463008497737/1087658590686429224',
    // Java profile base and outer face, 2026-11-29.
    playerName: 'nnn_percent',
    image: '/uploads/contributors/nnn_percent.png',
  },
  {
    id: 'stoneSupply',
    name: 'n0gisu',
    month: '2022-08',
    source:
      'https://discord.com/channels/737538781024092170/737538781024092173/1009749480616230933',
    // Java profile base and outer face, 2026-11-29.
    playerName: 'n0gisu',
    image: '/uploads/contributors/n0gisu.png',
  },
  {
    id: 'stoneNeeds',
    name: 'NCGpoteti',
    month: '2022-08',
    source:
      'https://discord.com/channels/737538781024092170/737538781024092173/1009748865756434452',
    // Java profile base and outer face, 2026-11-29.
    playerName: 'NCGpoteti',
    image: '/uploads/contributors/ncgpoteti.png',
  },
  {
    id: 'publicWorksGuide',
    name: 'Jagdsolid',
    month: '2021-02',
    source:
      'https://discord.com/channels/737538781024092170/737538781024092173/815230159128363060',
    // Java profile base and outer face, 2026-11-29.
    playerName: 'Jagdsolid',
    image: '/uploads/contributors/jagdsolid.png',
  },
  {
    id: 'filmingSample',
    name: 'moko1128',
    month: '2021-04',
    source:
      'https://discord.com/channels/737538781024092170/737538781024092173/832669233238245416',
    // Java profile base and outer face, 2026-11-29.
    playerName: 'moko1128',
    image: '/uploads/contributors/moko1128.png',
  },
  {
    id: 'workGroup',
    name: 'bamoshi4869',
    month: '2021-02',
    source:
      'https://discord.com/channels/737538781024092170/737538781024092173/809794459927445555',
    // Java profile base and outer face, 2026-11-29.
    playerName: 'bamoshi4869',
    image: '/uploads/contributors/bamoshi4869.png',
  },
  {
    id: 'netherTracks',
    name: 'shoooou',
    month: '2020-11',
    source:
      'https://discord.com/channels/737538781024092170/737538781024092173/781052990484119592',
    // Java profile base and outer face, 2026-11-29.
    playerName: 'shoooou',
    image: '/uploads/contributors/shoooou.png',
  },

  {
    id: 'animationEncoding',
    name: 'mugishino',
    month: '2021-03',
    source:
      'https://discord.com/channels/737538781024092170/737538781024092173/820651683746807828',
    // https://mc-map-main.acecore.net/tiles/faces/8x8/mugishino.png
    playerName: 'mugishino',
    image: '/uploads/contributors/mugishino.png',
  },
  {
    id: 'harvestFestivalGuide',
    name: 'たいやき',
    month: '2023-10',
    source:
      'https://discord.com/channels/737538781024092170/779569416438415421/1167836013142495353',
    // https://mc-map-main.acecore.net/tiles/faces/8x8/taiyaki5190.png
    playerName: 'taiyaki5190',
    image: '/uploads/contributors/taiyaki5190.png',
  },
  {
    id: 'photoMeetup',
    name: 'YM1529',
    month: '2022-03',
    source:
      'https://discord.com/channels/737538781024092170/737538781024092173/949567820822372372',
    // Java profile base and outer face, 2026-12-05.
    playerName: 'YM1529',
    image: '/uploads/contributors/ym1529.png',
  },
  {
    id: 'housingWelcome',
    name: 'Hagedokuro',
    month: '2022-04',
    source:
      'https://discord.com/channels/737538781024092170/737538781024092173/968470293171568651',
    // Java profile base and outer face, 2026-12-05.
    playerName: 'Hagedokuro',
    image: '/uploads/contributors/hagedokuro.png',
  },
  {
    id: 'buildingOffer',
    name: 'Barrel2next',
    month: '2022-04',
    source:
      'https://discord.com/channels/737538781024092170/737538781024092173/962334483879718922',
    // Java profile base and outer face, 2026-12-05.
    playerName: 'Barrel2next',
    image: '/uploads/contributors/barrel2next.png',
  },
  {
    id: 'pvpTesting',
    name: 'PillowKebap',
    month: '2023-10',
    source:
      'https://discord.com/channels/737538781024092170/773171457487929344/1164527658013569135',
    // https://mc-map-main.acecore.net/tiles/faces/8x8/PillowKebap.png
    playerName: 'PillowKebap',
    image: '/uploads/contributors/pillowkebap.png',
  },
  {
    id: 'floatingIslandRules',
    name: 'yanyan_fafnir',
    month: '2022-06',
    source:
      'https://discord.com/channels/737538781024092170/774152638450237460/982990352422162482',
    // Java profile base and outer face, 2026-12-05.
    playerName: 'yanyan_fafnir',
    image: '/uploads/contributors/yanyan_fafnir.png',
  },
  {
    id: 'lobbyHistoryProposal',
    name: 'taka8621',
    month: '2022-06',
    source:
      'https://discord.com/channels/737538781024092170/981569254031769700/982223863800823808',
    // Java profile base and outer face, 2026-12-06.
    playerName: 'taka8621',
    image: '/uploads/contributors/taka8621.png',
  },
  {
    id: 'treeFarmMaterials',
    name: 'ringoponn',
    month: '2021-08',
    source:
      'https://discord.com/channels/737538781024092170/737538781024092173/880025621185581077',
    // https://mc-map-main.acecore.net/tiles/faces/8x8/ringoponn.png
    playerName: 'ringoponn',
    image: '/uploads/contributors/ringoponn.png',
  },
  {
    id: 'largeBuildRecruitment',
    name: 'shu8',
    month: '2021-07',
    source:
      'https://discord.com/channels/737538781024092170/779569416438415421/865557677844725760',
    // Java profile base and outer face, 2026-12-06.
    playerName: 'shu8',
    image: '/uploads/contributors/shu8.png',
  },
  {
    id: 'gameShortcut',
    name: 'Game_Tokumei',
    month: '2021-02',
    source:
      'https://discord.com/channels/737538781024092170/737538781024092173/810506828270010389',
    // Java profile base and outer face, 2026-12-06.
    playerName: 'Game_Tokumei',
    image: '/uploads/contributors/game_tokumei.png',
  },
  {
    id: 'earlyLibraBuild',
    name: 'LibraI',
    month: '2020-12',
    source:
      'https://discord.com/channels/737538781024092170/737538781024092173/787261013220917258',
    // Java profile base and outer face, 2026-12-06.
    playerName: 'LibraI',
    image: '/uploads/contributors/librai.png',
  },
  {
    id: 'readingCafe',
    name: 'Kuro neko',
    month: '2021-05',
    source:
      'https://discord.com/channels/737538781024092170/773171457487929344/843002247506821131',
    // Java profile base and outer face, 2026-12-06.
    playerName: 'kuroneko229',
    image: '/uploads/contributors/kuroneko229.png',
  },
  {
    id: 'summerGroupPhoto',
    name: 'たいぼん',
    month: '2022-08',
    source:
      'https://discord.com/channels/737538781024092170/737538781024092173/1010903576312291428',
    // https://mc-map-main.acecore.net/tiles/faces/8x8/_BE_taibon0727.png
    playerName: '_BE_taibon0727',
    image: '/uploads/contributors/taibon0727.png',
  },
  {
    id: 'newAmagiMainLine',
    name: '天城ぬ～ん',
    month: '2026-04',
    source:
      'https://discord.com/channels/737538781024092170/779569416438415421/1494546435545497700',
    // https://mc-map-main.acecore.net/tiles/faces/8x8/Amagi_467.png
    playerName: 'Amagi_467',
    image: '/uploads/contributors/amagi_467.png',
  },
  {
    id: 'summerFestivalProgram',
    name: 'ゆりくん',
    month: '2022-08',
    source:
      'https://discord.com/channels/737538781024092170/779569416438415421/1010817999575449610',
    // https://mc-map-main.acecore.net/tiles/faces/8x8/BM_tsukiyurikun_.png
    playerName: 'BM_tsukiyurikun_',
    image: '/uploads/contributors/bm_tsukiyurikun.png',
  },
  {
    id: 'summerFireworksPreparation',
    name: 'miin2000',
    month: '2024-08',
    source:
      'https://discord.com/channels/737538781024092170/737538781024092173/1273607090912362566',
    // Java profile base and outer face, 2026-12-06.
    playerName: 'miin2000',
    image: '/uploads/contributors/miin2000.png',
  },
  {
    id: 'summerFireworksSupport',
    name: 'usualparrot',
    month: '2024-08',
    source:
      'https://discord.com/channels/737538781024092170/737538781024092173/1273611975695536140',
    // Java profile base and outer face, 2026-12-06.
    playerName: 'usualparrot',
    image: '/uploads/contributors/usualparrot.png',
  },
  {
    id: 'guiEarlyCommandHelp',
    name: 'gui___',
    month: '2021-02',
    source:
      'https://discord.com/channels/737538781024092170/737538781024092173/805818914985607209',
    // https://mc-map-lobby.acecore.net/tiles/faces/8x8/gui___.png
    playerName: 'gui___',
    image: '/uploads/contributors/gui.png',
  },
  {
    id: 'cokkaRecreationContest',
    name: 'golden_cokka',
    month: '2024-12',
    source:
      'https://discord.com/channels/737538781024092170/774152638450237460/1321764465976279084',
    // https://mc-map-main.acecore.net/tiles/faces/8x8/golden_cokka.png
    playerName: 'golden_cokka',
    image: '/uploads/contributors/golden_cokka.png',
  },
  {
    id: 'hattRecreationContest',
    name: 'My_name_is_hatt',
    month: '2024-12',
    source:
      'https://discord.com/channels/737538781024092170/774152638450237460/1321764465976279084',
    // https://mc-map-main.acecore.net/tiles/faces/8x8/My_name_is_hatt.png
    playerName: 'My_name_is_hatt',
    image: '/uploads/contributors/my_name_is_hatt.png',
  },
  {
    id: 'harubiePveMap',
    name: 'Harubie',
    month: '2024-03',
    source:
      'https://discord.com/channels/737538781024092170/1216934048719442030/1216934602510307328',
    // https://mc-map-main.acecore.net/tiles/faces/8x8/Harubie.png
    playerName: 'Harubie',
    image: '/uploads/contributors/harubie.png',
  },
  {
    id: 'sinzinRecreationContest',
    name: 'CPsinzin',
    month: '2024-12',
    source:
      'https://discord.com/channels/737538781024092170/774152638450237460/1321764465976279084',
    // https://mc-map-main.acecore.net/tiles/faces/8x8/CPsinzin.png
    playerName: 'CPsinzin',
    image: '/uploads/contributors/cpsinzin.png',
  },
  {
    id: 'kotaNightGuide',
    name: 'MKOTA_SAN',
    month: '2021-05',
    source:
      'https://discord.com/channels/737538781024092170/737538781024092173/837878690108932136',
    // Java profile base and outer face, 2026-12-06.
    playerName: 'MKOTA_SAN',
    image: '/uploads/contributors/mkota_san.png',
  },
  {
    id: 'yokaiAlleyStories',
    name: 'AristOf_bird',
    month: '2021-01',
    source:
      'https://discord.com/channels/737538781024092170/737538781024092173/800628845073793034',
    // Java profile base and outer face, 2026-12-06.
    playerName: 'AristOf_bird',
    image: '/uploads/contributors/aristof_bird.png',
  },
  {
    id: 'circuitBuildingIdeas',
    name: 'NocolorMercury80',
    month: '2025-07',
    source:
      'https://discord.com/channels/737538781024092170/737538781024092173/1397100852594085898',
    // https://mc-map-main.acecore.net/tiles/faces/8x8/NocolorMercury80.png
    playerName: 'NocolorMercury80',
    image: '/uploads/contributors/nocolormercury80.png',
  },
  {
    id: 'archiveRoomPhoto',
    name: 'dont_stop',
    month: '2022-06',
    source:
      'https://discord.com/channels/737538781024092170/981561783707906118/981564578313937006',
    // https://mc-map-main.acecore.net/tiles/faces/8x8/dont_stop.png
    playerName: 'dont_stop',
    image: '/uploads/contributors/dont_stop.png',
  },
  {
    id: 'welcomeAutomationProposal',
    name: 'sya_ri',
    month: '2021-08',
    source:
      'https://discord.com/channels/737538781024092170/737538781024092173/874516224946610216',
    // Java profile base and outer face, 2026-12-06.
    playerName: 'sya_ri',
    image: '/uploads/contributors/sya_ri.png',
  },
  {
    id: 'betweenTowerNoneViolet',
    name: 'none_violet',
    month: '2021-01',
    source:
      'https://discord.com/channels/737538781024092170/774152638450237460/798378478293614643',
    // https://mc-map-main.acecore.net/tiles/faces/8x8/none_violet.png
    playerName: 'none_violet',
    image: '/uploads/contributors/none_violet.png',
  },
  {
    id: 'betweenTowerTaisa68',
    name: 'taisa68',
    month: '2021-01',
    source:
      'https://discord.com/channels/737538781024092170/774152638450237460/798378478293614643',
    // Java profile base and outer face, 2026-12-06.
    playerName: 'taisa68',
    image: '/uploads/contributors/taisa68.png',
  },
  {
    id: 'betweenTowerFlare1011',
    name: 'Flare1011',
    month: '2021-01',
    source:
      'https://discord.com/channels/737538781024092170/774152638450237460/798378478293614643',
    // Java profile base and outer face, 2026-12-06.
    playerName: 'Flare1011',
    image: '/uploads/contributors/flare1011.png',
  },
  {
    id: 'pvFilmingPhoto',
    name: 'Nightmare_SOUND',
    month: '2023-03',
    source:
      'https://discord.com/channels/737538781024092170/779569416438415421/1088049402444271686',
    // https://mc-map-main.acecore.net/tiles/faces/8x8/Nightmare_SOUND.png
    playerName: 'Nightmare_SOUND',
    image: '/uploads/contributors/nightmare_sound.png',
  },
  {
    id: 'lobbyBuildAndPhotography',
    name: 'mallooo052',
    month: '2024-09',
    source:
      'https://discord.com/channels/737538781024092170/779569416438415421/1289225216630722570',
    // Java profile base and outer face, 2026-12-06.
    playerName: 'mallooo052',
    image: '/uploads/contributors/mallooo052.png',
  },
  {
    id: 'casinoConstruction',
    name: '_BE_StrangeDownp',
    month: '2024-09',
    source:
      'https://discord.com/channels/737538781024092170/779569416438415421/1289225625948913696',
    // https://mc-map-main.acecore.net/tiles/faces/8x8/_BE_StrangeDownp.png
    playerName: '_BE_StrangeDownp',
    image: '/uploads/contributors/_be_strangedownp.png',
  },
  {
    id: 'cityHallPhotography',
    name: 'yukyaa',
    month: '2024-09',
    source:
      'https://discord.com/channels/737538781024092170/779569416438415421/1289225489461936129',
    // https://mc-map-main.acecore.net/tiles/faces/8x8/yukyaa.png
    playerName: 'yukyaa',
    image: '/uploads/contributors/yukyaa.png',
  },
  {
    id: 'facilityGuide',
    name: 'Caruna',
    month: '2022-02',
    source:
      'https://discord.com/channels/737538781024092170/773171457487929344/939781213621714945',
    // Java profile base and outer face, 2026-12-06.
    playerName: 'Caruna',
    image: '/uploads/contributors/caruna.png',
  },
  {
    id: 'buildingMaterialSupport',
    name: 'ne1ne1',
    month: '2022-02',
    source:
      'https://discord.com/channels/737538781024092170/737538781024092173/942321130331582504',
    // Java profile base and outer face, 2026-12-06.
    playerName: 'ne1ne1',
    image: '/uploads/contributors/ne1ne1.png',
  },
  {
    id: 'largeHouseProposal',
    name: 'あめちゃん',
    month: '2022-03',
    source:
      'https://discord.com/channels/737538781024092170/737538781024092173/951653280189141053',
    // Java profile base and outer face, 2026-12-06.
    playerName: 'amechan0',
    image: '/uploads/contributors/amechan0.png',
  },
  {
    id: 'springFestivalPvpFinalist',
    name: 'tanto',
    month: '2022-04',
    source:
      'https://discord.com/channels/737538781024092170/737538781024092173/969956702919196712',
    // Java profile base and outer face, 2026-12-06.
    playerName: 'tanto',
    image: '/uploads/contributors/tanto.png',
  },
  {
    id: 'railPassageSpace',
    name: 'Yuki_0909',
    month: '2020-11',
    source:
      'https://discord.com/channels/737538781024092170/737538781024092173/782633424501997579',
    // Java profile base and outer face, 2026-12-06.
    playerName: 'Yuki_0909',
    image: '/uploads/contributors/yuki_0909.png',
  },
  {
    id: 'gunpowderGathering',
    name: 'amu_83833',
    month: '2020-12',
    source:
      'https://discord.com/channels/737538781024092170/737538781024092173/787545733707595837',
    // Java profile base and outer face, 2026-12-06.
    playerName: 'amu_83833',
    image: '/uploads/contributors/amu_83833.png',
  },
  {
    id: 'mapArtShowcase',
    name: 'yoshi_game',
    month: '2024-02',
    source:
      'https://discord.com/channels/737538781024092170/737538781024092173/1204766261234372699',
    // Java profile base and outer face, 2026-12-06.
    playerName: 'yoshi_game',
    image: '/uploads/contributors/yoshi_game.png',
  },
  {
    id: 'summerEventDecidingMatch',
    name: 'じゅんぺい',
    month: '2023-08',
    source: 'https://www.youtube.com/watch?v=oCuCHHE1wf8&t=8477s',
    sourceKind: 'recording',
    // Java profile base and outer face, 2026-12-12.
    playerName: 'junpei__k',
    image: '/uploads/contributors/junpei__k.png',
  },
  {
    id: 'winterSnowballYMDa3',
    name: 'YMDa3',
    month: '2025-12',
    source: winterSnowballRecording,
    sourceKind: 'recording',
    // Java profile and official main map face matched, 2026-12-12.
    playerName: 'YMDa3',
    image: '/uploads/contributors/ymda3.png',
  },
  {
    id: 'winterSnowballCoiny',
    name: '_BE_coiny9860',
    month: '2025-12',
    source: winterSnowballRecording,
    sourceKind: 'recording',
    // https://mc-map-main.acecore.net/tiles/faces/8x8/_BE_coiny9860.png
    playerName: '_BE_coiny9860',
    image: '/uploads/contributors/be-coiny9860.png',
  },
  {
    id: 'timeTrialRulesOisiisyouyu',
    name: 'oisiisyouyu',
    month: '2023-05',
    source:
      'https://discord.com/channels/737538781024092170/737538781024092173/1102592429271556226',
    // Java profile base and outer face, 2026-12-12.
    playerName: 'oisiisyouyu',
    image: '/uploads/contributors/oisiisyouyu.png',
  },
  {
    id: 'endExpeditionHelpLua',
    name: 'luaegvuabbva',
    month: '2026-11',
    source:
      'https://discord.com/channels/737538781024092170/737538781024092173/1576590331699396810',
    // Java profile and official main map face matched, 2026-12-12.
    playerName: 'luaegvuabbva',
    image: '/uploads/contributors/luaegvuabbva.png',
  },
  {
    id: 'mazeMaterialsMaikel',
    name: 'まいける',
    month: '2022-02',
    source:
      'https://discord.com/channels/737538781024092170/737538781024092173/945285793075839016',
    // https://mc-map-main.acecore.net/tiles/faces/8x8/_BE_Maikeltanaka.png
    playerName: '_BE_Maikeltanaka',
    image: '/uploads/contributors/be-maikeltanaka.png',
  },
] as const satisfies readonly ContributorProfile[]

type ProfileId = (typeof contributorProfiles)[number]['id']

export const boatCourseCredit = {
  name: 'Hako_Otoko',
  month: '2022-05',
  source: boatRaceAnnouncement,
}

export const festivalCredits = {
  year: '2025',
  source:
    'https://discord.com/channels/737538781024092170/779569416438415421/1411394624026710166',
}

interface RoadmapEntry {
  id: string
  state: 'held' | 'ended' | 'postponed' | 'mentioned' | 'proposals' | 'planned'
  date: string | null
  source: string
}

const aceServerNewsFirstIssue =
  'https://discord.com/channels/737538781024092170/774152638450237460/1580177218284298362'

export const roadmapEntries = [
  {
    id: 'contentServerBeta',
    state: 'ended',
    date: null,
    source:
      'https://discord.com/channels/737538781024092170/774152638450237460/1555731149119164427',
  },
  {
    id: 'trickOrRun',
    state: 'held',
    date: '2026-11-08',
    source:
      'https://discord.com/channels/737538781024092170/774152638450237460/1569004504991531160',
  },
  {
    id: 'witherFestival',
    state: 'postponed',
    date: null,
    source:
      'https://discord.com/channels/737538781024092170/774152638450237460/1569004504991531160',
  },
  {
    id: 'winterEvent',
    state: 'mentioned',
    date: null,
    source:
      'https://discord.com/channels/737538781024092170/774152638450237460/1569004504991531160',
  },
  {
    id: 'conceptServer',
    state: 'proposals',
    date: null,
    source: 'https://asv-wiki.acecore.net/article/concept-server-guide/',
  },
  {
    id: 'seasonAlphaPhaseout',
    state: 'planned',
    date: null,
    source: aceServerNewsFirstIssue,
  },
  {
    id: 'discordChannelReorganization',
    state: 'planned',
    date: null,
    source: aceServerNewsFirstIssue,
  },
] as const satisfies readonly RoadmapEntry[]

type RoadmapId = (typeof roadmapEntries)[number]['id']
export const roadmapCheckedDate = '2026-12-12'

export interface ContributorStoryCopy {
  navigation: string
  contributors: string
  roadmap: string
  history: string
  playerName: string
  skinAlt: string
  discordPostLink: string
  recordingLink: string
  discordNote: string
  profileDetails: Record<ProfileId, string>
  boatCourse: string
  festival: { title: string; description: string; link: string }
  checkedDate: string
  unscheduled: string
  status: Record<RoadmapEntry['state'], string>
  roadmapDetails: Record<
    RoadmapId,
    { title: string; description: string; link: string }
  >
}

export const contributorStoryCopy: Record<Locale, ContributorStoryCopy> = {
  ja: {
    navigation: 'この記事の目次',
    contributors: '協力者紹介',
    roadmap: 'ロードマップ',
    history: '活動の記録',
    playerName: 'Minecraft ID',
    skinAlt: '{name}のMinecraftスキンの顔',
    discordPostLink: 'Discordの元投稿',
    recordingLink: '公式録画',
    discordNote: 'Discordの投稿を見るには公式サーバーへの参加が必要です。',
    profileDetails: {
      timeTrialRulesOisiisyouyu:
        'ゲーム内で、タイムアタックのルールを一緒に作る提案に賛同しました。',
      endExpeditionHelpLua:
        'エンド攻略の写真が共有される前のゲーム内チャットで、手伝いが必要か尋ねました。',
      mazeMaterialsMaikel:
        'アカシア材の迷路を計画し、原木集めへの協力を呼びかけました。',
      winterSnowballYMDa3: '年末イベントの雪合戦に赤チームで出場しました。',
      winterSnowballCoiny: '年末イベントの雪合戦に赤チームで出場しました。',
      summerEventDecidingMatch:
        'エースフェス夏の陣で魔法側の交代選手として出場し、勝敗を決める対戦に勝利しました。',
      railPassageSpace:
        '鉄道拠点の計画で、連絡通路を作る場所を確保すると引き受けました。',
      gunpowderGathering:
        'ゲーム内で、火薬集めを手伝ってほしいと呼びかけました。',
      mapArtShowcase:
        'Minecraftの地図を使って作った大きな地図絵をゲーム内で紹介しました。',
      springFestivalPvpFinalist:
        '第2回エースフェスのPvP杯で準優勝し、試合後に決勝を振り返りました。',
      cityHallPhotography: 'A鯖写真部の市役所紹介で撮影を担当しました。',
      facilityGuide:
        'クモトラップとネザー採掘場への行き方をまとめた資料を共有しました。',
      buildingMaterialSupport: 'ゲーム内で資材を提供し、共同作業を支えました。',
      largeHouseProposal: 'ゲーム内で大きな家を一緒に建てる案を出しました。',
      pvFilmingPhoto:
        '旧ワールドPVの撮影会で共有された写真に、ゲーム内表示名が写っています。',
      lobbyBuildAndPhotography:
        'ロビーの建築を手がけ、写真部の記事の写真も撮影しました。',
      casinoConstruction:
        'POCKET ACES CASINOの制作に参加し、写真部の記事で副支配人として紹介されました。',
      archiveRoomPhoto:
        '「エースサーバー百景」に、チェストが並ぶ部屋の写真を寄せました。',
      welcomeAutomationProposal:
        'サーバーに初めて参加した人を判定し、案内を自動化する方法を提案しました。',
      betweenTowerNoneViolet:
        'ピクセルアートを中心に活動するBetween Towerの初期メンバーとして紹介されました。',
      betweenTowerTaisa68:
        'ピクセルアートを中心に活動するBetween Towerの初期メンバーとして紹介されました。',
      betweenTowerFlare1011:
        'ピクセルアートを中心に活動するBetween Towerの初期メンバーとして紹介されました。',
      circuitBuildingIdeas:
        'サーキットの空き地2か所に建てるものの案を、ゲーム内チャットで募りました。',
      kotaNightGuide:
        'ゲーム内チャットで、就寝すると夜がスキップされる当時の仕組みを案内しました。',
      yokaiAlleyStories: '建築中の「妖怪横丁」で読める怪談を募りました。',
      guiEarlyCommandHelp:
        'ゲーム内チャットで、プレイヤーの頭を出すコマンドの書き方を案内しました。',
      cokkaRecreationContest:
        '「つなぐASF」の再現建築コンテストに参加し、結果発表に名前が載りました。',
      hattRecreationContest:
        '「つなぐASF」の再現建築コンテストで2位に入りました。',
      harubiePveMap:
        'PvEマップを制作し、公開スレッドに配布データが掲載されました。',
      sinzinRecreationContest:
        '「つなぐASF」の再現建築コンテストに途中から参加し、結果発表に名前が載りました。',
      summerFestivalProgram:
        '2022年の新夏祭りで、花火大会やPV試聴会など当日のプログラムを案内しました。',
      summerFireworksPreparation:
        '2024年の夏祭りで、花火の準備を手伝い、最初の3列がそろったと報告しました。',
      summerFireworksSupport:
        '2024年の夏祭りで大玉花火の準備を手伝い、miin2000から感謝を伝えられました。',
      gameShortcut: 'ゲーム内に近道を作り、完成を画像付きで報告しました。',
      earlyLibraBuild:
        '開設初期に、ゲーム内チャットで建築の完成を報告しました。',
      readingCafe: '駅チカに、本を自由に読める立ち読みカフェを作りました。',
      summerGroupPhoto: 'ゲーム内で夏祭りの記念撮影への参加を呼びかけました。',
      newAmagiMainLine:
        '天城鉄道の新天城本線の開通を、公式Discordの公開掲示板で告知しました。',
      lobbyHistoryProposal:
        '新ロビーへの移行を世界の設定に組み込み、歴代のロビーを作る案を出しました。',
      treeFarmMaterials:
        'ツリーファームの資材集めをゲーム内で手伝ってほしいと呼びかけました。',
      largeBuildRecruitment:
        'クリエイティブで進めていた2,000×2,000規模の建築に協力する人を募りました。',
      photoMeetup: 'ゲーム内で、記念撮影に集まる場所を案内しました。',
      housingWelcome:
        'ゲーム内で、建物の近くに家を建ててもよいと案内しました。',
      buildingOffer: 'ほかの参加者に、建築を手伝うと申し出ました。',
      pvpTesting: 'PvP企画を試すテスターを募集しました。',
      floatingIslandRules:
        '浮島コンテストのルールをまとめ、申し込み方法を案内しました。',
      animationEncoding:
        '後半が未完成だった線画アニメーションの途中版をエンコードし、Discordで共有しました。',
      harvestFestivalGuide:
        'Hatt大収穫祭2023のルールや日程を知らせ、参加方法を案内しました。',
      workGroup: '作業部を運営し、一緒に作業する人を募りました。',
      netherTracks:
        'ネザーの線路を敷くため、建設会社のメンバーに協力を呼びかけました。',
      publicWorksGuide:
        '公共事業部の街灯と共用施設の整備をゲーム内で案内しました。',
      filmingSample: '参考動画を共有し、影を付けた撮影を提案しました。',
      parkArchive:
        '遊園地周辺の地図や、ネザーの線路・ゲートを写真で記録しました。',
      filmingMap: 'PV撮影に備えて、n城周辺の足場や木の位置を地図に示しました。',
      stoneSupply: '建築のために石材を定期的に届けると申し出ました。',
      stoneNeeds: '建築のために石系の素材が大量に必要だと伝えました。',
      dungeonFloors:
        'ダンジョンを共同制作し、階ごとに担当を分けていたことを伝えました。',
      monorailLoop: 'エースモノレール1号線の環状化を報告しました。',
      pvpRecruitment: '賞品のあるPvP大会の選手をゲーム内で募りました。',
      potatoChallenge:
        'エースフェスで、じゃがいもをいくつ集められるか試す企画を実施しました。',
      chatBridge: 'MinecraftとDiscordのチャットをつなぐ仕組みを作りました。',
      raceAnnounce: '代替のボートレースを告知し、使用する会場を案内しました。',
      discordRoles: 'トラブルやサーバー停止の連絡用Discordロールを作りました。',
      technicalLecture:
        'サーバーとインターネットをテーマにした第1回技術講座を案内しました。',
      summerStall: '2022年の夏祭りに出店することを案内しました。',
    },
    boatCourse: '代替ボートレースの会場として案内されたレース場を作りました。',
    festival: {
      title: '夏まつりをつくった人たち',
      description:
        '花火、サーキット、ゴルフ、PvP。参加者が企画や準備を分担しました。',
      link: '開催後の謝辞',
    },
    checkedDate: '{date}時点',
    unscheduled: '日程未発表',
    status: {
      postponed: '延期',
      held: '開催済み',
      ended: 'テスト終了',
      mentioned: '言及あり',
      planned: '方針発表',
      proposals: '提案受付',
    },
    roadmapDetails: {
      contentServerBeta: {
        title: 'コンテンツサーバーのオープンベータ',
        description:
          '10月3日〜11日の予定で、DuelとFishingを試せるオープンベータが案内されました。',
        link: '開催期間と終了のお知らせ',
      },
      trickOrRun: {
        title: 'Trick-or-run',
        description:
          '指定されたアイテムを集めて納品する秋のイベントを開催しました。',
        link: '開催結果',
      },
      witherFestival: {
        title: 'ウィザー祭り',
        description: '11月9日のTrick-or-run開催報告で延期が発表されました。',
        link: '延期のお知らせ',
      },
      winterEvent: {
        title: '冬のイベント企画',
        description:
          '11月の開催結果の報告で、冬の大型企画に向けて、参加しやすい日程を調査する方針が示されました。',
        link: '冬の企画に触れた報告',
      },
      conceptServer: {
        title: 'コンセプト鯖の提案',
        description:
          'プレイヤーが新しい遊び方を提案し、運営が内容を確認します。',
        link: '提案方法を読む',
      },
      seasonAlphaPhaseout: {
        title: 'シーズンαの運用終了',
        description:
          '運営はシーズンαの運用を終了する方針を発表し、生活鯖のバージョン更新の再開を検討しています。',
        link: 'Ace Server News創刊号の告知',
      },
      discordChannelReorganization: {
        title: 'Discordチャンネルの再編',
        description:
          'チャンネル名や並び順を見直す方針が発表されました。一部のチャンネルはアーカイブされる可能性があります。',
        link: 'Ace Server News創刊号の告知',
      },
    },
  },
  en: {
    navigation: 'On this page',
    contributors: 'Contributors',
    roadmap: 'Roadmap',
    history: 'Activity record',
    playerName: 'Minecraft ID',
    skinAlt: 'Face of {name}’s Minecraft skin',
    discordPostLink: 'Original Discord post',
    recordingLink: 'Official recording',
    discordNote: 'Join the official Discord server to read its posts.',
    profileDetails: {
      timeTrialRulesOisiisyouyu:
        'Agreed to help draw up time trial rules in the in-game chat.',
      endExpeditionHelpLua:
        'Asked in the in-game chat if help was needed before the End expedition photos were shared.',
      mazeMaterialsMaikel:
        'Planned an acacia maze and asked players to help gather logs.',
      winterSnowballYMDa3:
        'Played on the red team in the year-end event’s snowball match.',
      winterSnowballCoiny:
        'Played on the red team in the year-end event’s snowball match.',
      summerEventDecidingMatch:
        'Came in as a substitute for the magic side at the Ace Festival summer event and won the deciding match.',
      railPassageSpace:
        'Offered to set aside space for a connecting passage in the railway hub plan.',
      gunpowderGathering: 'Asked for help gathering gunpowder in the game.',
      mapArtShowcase:
        'Showed a large piece of map art made with Minecraft maps.',
      springFestivalPvpFinalist:
        'Finished as runner-up in the second Ace Festival PvP Cup and reflected on the final after the match.',
      cityHallPhotography:
        'Photographed the city hall for the Aceserver photography club’s feature.',
      facilityGuide:
        'Shared a guide to reaching the spider farm and the Nether mining area.',
      buildingMaterialSupport:
        'Supplied materials in-game to help with shared work.',
      largeHouseProposal:
        'Suggested teaming up to build a large house in-game.',
      pvFilmingPhoto:
        'Their in-game name appears in a photo shared from the old-world promotional video shoot.',
      lobbyBuildAndPhotography:
        'Helped build the lobby and took the photographs used in the Photography Club article.',
      casinoConstruction:
        'Helped build POCKET ACES CASINO and was named deputy manager in the Photography Club article.',
      archiveRoomPhoto:
        'Shared a photo of a room lined with chests for the Aceserver scenery archive.',
      welcomeAutomationProposal:
        'Proposed a way to detect first-time players and automate their welcome.',
      betweenTowerNoneViolet:
        'Named as an early member of Between Tower, a group focused on pixel art.',
      betweenTowerTaisa68:
        'Named as an early member of Between Tower, a group focused on pixel art.',
      betweenTowerFlare1011:
        'Named as an early member of Between Tower, a group focused on pixel art.',
      circuitBuildingIdeas:
        'Invited players in the in-game chat to suggest builds for two empty plots at the circuit.',
      kotaNightGuide:
        'Explained in game chat how sleeping skipped the night at the time.',
      yokaiAlleyStories:
        'Invited players to contribute ghost stories for Yokai Alley while it was under construction.',
      guiEarlyCommandHelp:
        'Explained in game chat how to write a command that gives you a player head.',
      cokkaRecreationContest:
        'Took part in the recreation build contest at Tsunagu ASF and was listed in the results.',
      hattRecreationContest:
        'Placed second in the recreation build contest at Tsunagu ASF.',
      harubiePveMap:
        'Created a PvE map whose download was shared in a public thread.',
      sinzinRecreationContest:
        'Joined the recreation build contest at Tsunagu ASF after it began and was listed in the results.',
      summerFestivalProgram:
        'Announced the program for the 2022 summer festival, including the fireworks show and PV screening.',
      summerFireworksPreparation:
        'Helped prepare the fireworks for the 2024 summer festival and reported that the first three rows were ready.',
      summerFireworksSupport:
        'Helped prepare the large fireworks at the 2024 summer festival and received thanks from miin2000.',
      gameShortcut:
        'Built an in-game shortcut and shared a picture of the completed route.',
      earlyLibraBuild:
        'Reported the completion of a build in the early days of the server.',
      readingCafe: 'Built a café in Ekichika where visitors could read books.',
      summerGroupPhoto:
        'Invited players in-game to join the summer festival group photo.',
      newAmagiMainLine:
        'Announced the opening of Amagi Railway’s new main line on the public board.',
      lobbyHistoryProposal:
        'Proposed making the move to the new lobby part of the world’s story and building versions of earlier lobbies.',
      treeFarmMaterials:
        'Asked other players in-game to help gather materials for a tree farm.',
      largeBuildRecruitment:
        'Recruited helpers for a 2,000 × 2,000 build in Creative mode.',
      photoMeetup:
        'Directed players to the in-game meeting point for a group photo.',
      housingWelcome:
        'Let players know they could build homes near the building.',
      buildingOffer: 'Offered to help another player with construction.',
      pvpTesting: 'Recruited players to test a PvP activity.',
      floatingIslandRules:
        'Published the floating island contest rules and explained how to enter.',
      animationEncoding:
        'Encoded a work-in-progress line-art animation and shared it on Discord while its second half was still unfinished.',
      harvestFestivalGuide:
        'Announced the rules and schedule for the 2023 Hatt Harvest Festival and explained how to join.',
      workGroup: 'Ran the Work Group and invited players to join.',
      netherTracks:
        'Asked members of the construction company to help lay Nether tracks.',
      publicWorksGuide:
        'Introduced the Public Works Department’s streetlights and shared facilities in-game.',
      filmingSample:
        'Shared sample footage and suggested filming with shadows enabled.',
      parkArchive:
        'Shared images documenting the area around the amusement park, along with Nether tracks and portals.',
      filmingMap:
        'Marked scaffolding and trees around n Castle on a map to prepare for filming the promotional video.',
      stoneSupply: 'Offered to deliver stone regularly for a build.',
      stoneNeeds:
        'Explained that a build needed a large quantity of stone materials.',
      dungeonFloors:
        'Explained how contributors divided dungeon construction between floors.',
      monorailLoop:
        'Reported that Ace Monorail Line 1 had been completed as a loop.',
      pvpRecruitment:
        'Invited players in-game to enter a PvP tournament with prizes.',
      potatoChallenge: 'Ran a potato-collecting challenge during Ace Fest.',
      chatBridge: 'Built the system that links in-game chat to Discord.',
      raceAnnounce:
        'Announced the alternate boat race and introduced its venue.',
      discordRoles:
        'Created Discord roles for reporting problems and server outages.',
      technicalLecture:
        'Announced the first technical talk on servers and the internet.',
      summerStall: 'Announced a stall at the 2022 Summer Festival.',
    },
    boatCourse:
      'Built the course announced as the venue for the alternate boat race.',
    festival: {
      title: 'The people behind the Summer Festival',
      description:
        'Players shared planning and preparation for fireworks, circuit racing, golf, and PvP.',
      link: 'Post-event acknowledgments',
    },
    checkedDate: 'As of {date}',
    unscheduled: 'Date not announced',
    status: {
      postponed: 'Postponed',
      held: 'Held',
      ended: 'Test ended',
      mentioned: 'Mentioned',
      planned: 'Plan announced',
      proposals: 'Open to proposals',
    },
    roadmapDetails: {
      contentServerBeta: {
        title: 'Content server open beta',
        description:
          'The open beta was scheduled for October 3–11, with Duel and Fishing available to try.',
        link: 'Beta schedule and closure notice',
      },
      trickOrRun: {
        title: 'Trick-or-run',
        description:
          'Players collected and delivered specified items at this autumn event.',
        link: 'Event results',
      },
      witherFestival: {
        title: 'Wither Festival',
        description:
          'The November 9 Trick-or-run results post announced the postponement.',
        link: 'Postponement notice',
      },
      winterEvent: {
        title: 'Winter event',
        description:
          'The November results post mentioned a possible major winter event and plans to survey players about dates.',
        link: 'Report mentioning the winter event',
      },
      conceptServer: {
        title: 'Propose a concept server',
        description:
          'Players can pitch a new way to play for the server team to review.',
        link: 'How to submit a proposal',
      },
      seasonAlphaPhaseout: {
        title: 'Season Alpha phase-out',
        description:
          'The server team announced plans to end Season Alpha and is considering resuming version updates on the survival server.',
        link: 'Announcement of the first issue of Ace Server News',
      },
      discordChannelReorganization: {
        title: 'Discord channel reorganization',
        description:
          'The team announced plans to revise channel names and order. Some channels may be archived.',
        link: 'Announcement of the first issue of Ace Server News',
      },
    },
  },
  'zh-cn': {
    navigation: '本页目录',
    contributors: '贡献者',
    roadmap: '路线图',
    history: '活动记录',
    playerName: 'Minecraft ID',
    skinAlt: '{name} 的 Minecraft 皮肤头像',
    discordPostLink: 'Discord 原帖',
    recordingLink: '官方录像',
    discordNote: '加入官方 Discord 服务器即可查看帖子。',
    profileDetails: {
      timeTrialRulesOisiisyouyu: '在游戏聊天中同意一起制定计时挑战的规则。',
      endExpeditionHelpLua:
        '在末地攻略照片分享之前，曾在游戏聊天中询问是否需要帮忙。',
      mazeMaterialsMaikel: '计划建造金合欢木迷宫，并号召大家帮忙收集原木。',
      winterSnowballYMDa3: '在年末活动的雪球对战中代表红队参赛。',
      winterSnowballCoiny: '在年末活动的雪球对战中代表红队参赛。',
      summerEventDecidingMatch:
        '在 Ace Festival 夏季活动中替补出场，代表魔法队赢下了决定胜负的一场比赛。',
      railPassageSpace: '在铁路据点的规划中，主动提出为连接通道预留空间。',
      gunpowderGathering: '在游戏中邀请其他玩家协助收集火药。',
      mapArtShowcase: '在游戏中展示了用 Minecraft 地图制作的大型地图画。',
      springFestivalPvpFinalist:
        '在第二届 Ace Festival 的 PvP 杯中获得亚军，并在赛后回顾了决赛。',
      cityHallPhotography: '为 Aceserver 摄影部的市政厅介绍拍摄了照片。',
      facilityGuide: '分享了前往蜘蛛刷怪塔和下界采掘场的路线资料。',
      buildingMaterialSupport: '在游戏中提供建材，支持了共同作业。',
      largeHouseProposal: '在游戏中提议一起建造一座大房子。',
      pvFilmingPhoto: '游戏内显示名出现在旧世界宣传片拍摄活动的照片中。',
      lobbyBuildAndPhotography: '参与建造大厅，并为摄影部的文章拍摄照片。',
      casinoConstruction:
        '参与建造 POCKET ACES CASINO，摄影部的文章将其介绍为副经理。',
      archiveRoomPhoto:
        '为「Aceserver 百景」分享了一张摆着一排排箱子的房间照片。',
      welcomeAutomationProposal:
        '提出识别首次加入服务器的玩家并自动发送欢迎指南的方法。',
      betweenTowerNoneViolet:
        '在早期名册中被列为像素艺术创作小组 Between Tower 的成员。',
      betweenTowerTaisa68:
        '在早期名册中被列为像素艺术创作小组 Between Tower 的成员。',
      betweenTowerFlare1011:
        '在早期名册中被列为像素艺术创作小组 Between Tower 的成员。',
      circuitBuildingIdeas: '在游戏聊天中征集赛车场两处空地的建筑方案。',
      kotaNightGuide: '在游戏聊天中介绍了当时通过睡觉跳过夜晚的机制。',
      yokaiAlleyStories: '为正在建造的妖怪小巷征集供玩家阅读的怪谈。',
      guiEarlyCommandHelp: '在游戏聊天中说明了获取玩家头颅的命令写法。',
      cokkaRecreationContest:
        '参加了 Tsunagu ASF 的复刻建筑比赛，名字出现在结果公告中。',
      hattRecreationContest: '在 Tsunagu ASF 的复刻建筑比赛中获得第二名。',
      harubiePveMap: '制作了 PvE 地图，下载文件在公开讨论串中分享。',
      sinzinRecreationContest:
        '在 Tsunagu ASF 的复刻建筑比赛开始后加入，名字出现在结果公告中。',
      summerFestivalProgram:
        '公布了 2022 年夏祭当天的节目，包括烟花大会和宣传片试映。',
      summerFireworksPreparation:
        '协助准备 2024 年夏祭的烟花，并报告前三排已经备好。',
      summerFireworksSupport:
        '协助准备 2024 年夏祭的大型烟花，miin2000 为此向其致谢。',
      gameShortcut: '在游戏中修建了一条近路，并附图报告完工。',
      earlyLibraBuild: '在服务器开设初期，通过游戏聊天报告一项建筑完工。',
      readingCafe: '在站区 Ekichika 建造了供访客读书的阅读咖啡馆。',
      summerGroupPhoto: '在游戏中号召玩家参加夏祭纪念合照。',
      newAmagiMainLine: '在公开公告板上宣布天城铁道新天城本线开通。',
      lobbyHistoryProposal: '提议把迁往新大厅写进世界设定，并重建历代大厅。',
      treeFarmMaterials: '在游戏中邀请其他玩家协助收集树场的建筑材料。',
      largeBuildRecruitment:
        '为正在创造模式中进行的 2,000 × 2,000 大型建造项目招募帮手。',
      photoMeetup: '在游戏内为玩家指明了合影集合地点。',
      housingWelcome: '在游戏内告诉玩家可以在该建筑附近盖房。',
      buildingOffer: '主动提出协助另一名玩家建造。',
      pvpTesting: '为 PvP 活动招募了测试玩家。',
      floatingIslandRules: '整理了浮空岛比赛的规则，并说明了报名方式。',
      animationEncoding: '将后半段尚未完成的线稿动画编码后分享到 Discord。',
      harvestFestivalGuide:
        '公布了 2023 年 Hatt 大丰收节的规则和日程，并说明了参加方法。',
      workGroup: '负责运营作业部，并邀请玩家加入共同工作。',
      netherTracks: '向建设公司的成员招募帮手，一起铺设下界铁轨。',
      publicWorksGuide: '在游戏内介绍了公共事业部的路灯和共用设施建设。',
      filmingSample: '分享了参考视频，并建议开启阴影效果拍摄。',
      parkArchive: '用图片记录了游乐园周边以及下界的轨道和传送门。',
      filmingMap: '为宣传片拍摄做准备，在地图上标出了 n 城周边的脚手架和树木。',
      stoneSupply: '提出定期为建设工程送来石料。',
      stoneNeeds: '说明建筑工程需要大量石质建材。',
      dungeonFloors: '介绍了多人合作建造地下城并按楼层分工的做法。',
      monorailLoop: '报告 Ace 单轨列车 1 号线已连成环线。',
      pvpRecruitment: '在游戏内为设有奖品的 PvP 比赛招募选手。',
      potatoChallenge: '在 Ace Fest 期间举办了土豆收集挑战。',
      chatBridge: '制作了连接游戏内聊天与 Discord 的系统。',
      raceAnnounce: '发布了替代赛艇比赛的公告，并介绍了比赛场地。',
      discordRoles: '创建了用于通报故障和服务器停机的 Discord 身份组。',
      technicalLecture: '发布了首场技术讲座的通知，主题是服务器和互联网。',
      summerStall: '发布了将在 2022 年夏日祭摆摊的消息。',
    },
    boatCourse: '建造了公告中介绍的替代赛艇比赛场地。',
    festival: {
      title: '夏日祭的幕后贡献者',
      description: '玩家分工筹备烟花、赛道竞速、高尔夫和 PvP。',
      link: '活动结束后的致谢',
    },
    checkedDate: '截至 {date}',
    unscheduled: '日期尚未公布',
    status: {
      postponed: '已延期',
      held: '已举办',
      ended: '测试结束',
      mentioned: '已提及',
      planned: '计划已公布',
      proposals: '征集提案',
    },
    roadmapDetails: {
      contentServerBeta: {
        title: '内容服务器公开测试',
        description:
          '公开测试原定于 10 月 3 日至 11 日举行，玩家可以体验 Duel 和 Fishing。',
        link: '测试时间与结束公告',
      },
      trickOrRun: {
        title: 'Trick-or-run',
        description: '在这场秋季活动中，玩家收集并提交了指定物品。',
        link: '活动结果',
      },
      witherFestival: {
        title: '凋灵祭',
        description: '11月9日的 Trick-or-run 活动结果帖公布了延期消息。',
        link: '延期公告',
      },
      winterEvent: {
        title: '冬季活动',
        description:
          '11 月发布的活动结果提到可能举办大型冬季活动，并计划征询玩家方便参加的日期。',
        link: '提及冬季活动的公告',
      },
      conceptServer: {
        title: '玩法概念服提案',
        description: '玩家可以提出新的玩法，由服务器运营团队审核。',
        link: '查看提交流程',
      },
      seasonAlphaPhaseout: {
        title: '赛季 Alpha 停运计划',
        description:
          '运营团队宣布计划停止运营赛季 Alpha，并在考虑恢复生存服务器的版本更新。',
        link: '《Ace Server News》创刊号公告',
      },
      discordChannelReorganization: {
        title: 'Discord 频道调整',
        description:
          '运营团队公布了调整频道名称和顺序的计划。部分频道可能会被归档。',
        link: '《Ace Server News》创刊号公告',
      },
    },
  },
  es: {
    navigation: 'En esta página',
    contributors: 'Colaboradores',
    roadmap: 'Hoja de ruta',
    history: 'Historial de actividades',
    playerName: 'ID de Minecraft',
    skinAlt: 'Cara de la skin de Minecraft de {name}',
    discordPostLink: 'Publicación original en Discord',
    recordingLink: 'Grabación oficial',
    discordNote:
      'Para leer las publicaciones, únete al servidor oficial de Discord.',
    profileDetails: {
      timeTrialRulesOisiisyouyu:
        'Aceptó en el chat del juego ayudar a redactar las reglas de una contrarreloj.',
      endExpeditionHelpLua:
        'Preguntó en el chat del juego si hacía falta ayuda antes de que se compartieran las fotos de la incursión en el End.',
      mazeMaterialsMaikel:
        'Planeó un laberinto de acacia y pidió ayuda para reunir troncos.',
      winterSnowballYMDa3:
        'Jugó en el equipo rojo en la batalla de bolas de nieve del evento de fin de año.',
      winterSnowballCoiny:
        'Jugó en el equipo rojo en la batalla de bolas de nieve del evento de fin de año.',
      summerEventDecidingMatch:
        'Entró como suplente del equipo de magia en el evento de verano del Ace Festival y ganó el encuentro decisivo.',
      railPassageSpace:
        'Se ofreció a reservar espacio para un pasadizo en el proyecto del centro ferroviario.',
      gunpowderGathering: 'Pidió ayuda para reunir pólvora en el juego.',
      mapArtShowcase:
        'Mostró en el juego una obra de gran tamaño realizada con mapas de Minecraft.',
      springFestivalPvpFinalist:
        'Quedó subcampeón en la Copa PvP del segundo Ace Festival y comentó la final tras el combate.',
      cityHallPhotography:
        'Hizo las fotos del ayuntamiento para el artículo del club de fotografía de Aceserver.',
      facilityGuide:
        'Compartió una guía para llegar a la granja de arañas y a la zona de minería del Nether.',
      buildingMaterialSupport:
        'Aportó materiales en el juego para ayudar con el trabajo colectivo.',
      largeHouseProposal:
        'Propuso construir juntos una casa grande en el juego.',
      pvFilmingPhoto:
        'Su nombre de juego aparece en una foto compartida de la grabación del vídeo promocional del mundo antiguo.',
      lobbyBuildAndPhotography:
        'Ayudó a construir el vestíbulo y tomó las fotos utilizadas en el artículo del Club de Fotografía.',
      casinoConstruction:
        'Ayudó a construir el POCKET ACES CASINO y el artículo del club lo presentó como subgerente.',
      archiveRoomPhoto:
        'Compartió una foto de una sala llena de cofres para el archivo de paisajes de Aceserver.',
      welcomeAutomationProposal:
        'Propuso una forma de detectar a los jugadores que entraban por primera vez y automatizar su bienvenida.',
      betweenTowerNoneViolet:
        'Figura entre los primeros integrantes de Between Tower, un grupo centrado en el arte de píxeles.',
      betweenTowerTaisa68:
        'Figura entre los primeros integrantes de Between Tower, un grupo centrado en el arte de píxeles.',
      betweenTowerFlare1011:
        'Figura entre los primeros integrantes de Between Tower, un grupo centrado en el arte de píxeles.',
      circuitBuildingIdeas:
        'Pidió en el chat del juego propuestas para construir en dos parcelas libres del circuito.',
      kotaNightGuide:
        'Explicó en el chat del juego cómo funcionaba entonces el salto de la noche al dormir.',
      yokaiAlleyStories:
        'Pidió relatos de miedo para el Callejón Yokai mientras se construía.',
      guiEarlyCommandHelp:
        'Explicó en el chat del juego cómo escribir el comando para obtener una cabeza de jugador.',
      cokkaRecreationContest:
        'Participó en el concurso de recreación de construcciones de Tsunagu ASF y figuró en los resultados.',
      hattRecreationContest:
        'Quedó en segundo lugar en el concurso de recreación de construcciones de Tsunagu ASF.',
      harubiePveMap:
        'Creó un mapa PvE que se compartió para descarga en un hilo público.',
      sinzinRecreationContest:
        'Se incorporó al concurso de recreación de construcciones de Tsunagu ASF una vez iniciado y figuró en los resultados.',
      summerFestivalProgram:
        'Anunció el programa del festival de verano de 2022, con los fuegos artificiales y la proyección del vídeo promocional.',
      summerFireworksPreparation:
        'Ayudó a preparar los fuegos artificiales del festival de verano de 2024 e informó de que las tres primeras filas estaban listas.',
      summerFireworksSupport:
        'Ayudó a preparar los fuegos artificiales de gran tamaño del festival de verano de 2024 y recibió el agradecimiento de miin2000.',
      gameShortcut:
        'Construyó un atajo en el juego y compartió una imagen de la ruta terminada.',
      earlyLibraBuild:
        'Comunicó en el chat del juego el fin de una construcción durante los primeros meses del servidor.',
      readingCafe:
        'Construyó en Ekichika un café donde los visitantes podían leer libros.',
      summerGroupPhoto:
        'Invitó a los jugadores a participar en la foto de grupo del festival de verano.',
      newAmagiMainLine:
        'Anunció en el tablón público la apertura de la nueva línea principal del Ferrocarril de Amagi.',
      lobbyHistoryProposal:
        'Propuso integrar el traslado al nuevo vestíbulo en la historia del mundo y recrear los anteriores.',
      treeFarmMaterials:
        'Pidió ayuda en el juego para reunir materiales para una granja de árboles.',
      largeBuildRecruitment:
        'Buscó colaboradores para una construcción de 2.000 × 2.000 en modo Creativo.',
      photoMeetup: 'Indicó en el juego dónde reunirse para una foto de grupo.',
      housingWelcome:
        'Avisó en el juego de que se podían construir casas cerca del edificio.',
      buildingOffer: 'Se ofreció a ayudar a otro jugador con una construcción.',
      pvpTesting: 'Buscó jugadores para probar una actividad de PvP.',
      floatingIslandRules:
        'Publicó las reglas del concurso de islas flotantes y explicó cómo inscribirse.',
      animationEncoding:
        'Codificó y compartió en Discord una animación de dibujos de línea cuya segunda mitad aún estaba en preparación.',
      harvestFestivalGuide:
        'Anunció las reglas y el calendario del Festival de la Cosecha de Hatt de 2023 y explicó cómo participar.',
      workGroup:
        'Dirigió el Grupo de Trabajo e invitó a otros jugadores a unirse.',
      netherTracks:
        'Pidió a los miembros de la constructora que ayudaran a tender vías en el Nether.',
      publicWorksGuide:
        'Presentó en el juego el alumbrado y las instalaciones compartidas del Departamento de Obras Públicas.',
      filmingSample:
        'Compartió un vídeo de referencia y propuso grabar con sombras.',
      parkArchive:
        'Documentó con imágenes el entorno del parque de atracciones y las vías y portales del Nether.',
      filmingMap:
        'Marcó en un mapa los andamios y árboles alrededor del castillo n para preparar la grabación del vídeo promocional.',
      stoneSupply:
        'Se ofreció a entregar piedra con regularidad para una construcción.',
      stoneNeeds:
        'Explicó que una construcción necesitaba muchos materiales de piedra.',
      dungeonFloors:
        'Explicó cómo se repartió por pisos la construcción conjunta de una mazmorra.',
      monorailLoop:
        'Anunció que la línea 1 del monorraíl Ace se había completado como línea circular.',
      pvpRecruitment:
        'Reclutó en el juego a participantes para un torneo PvP con premios.',
      potatoChallenge:
        'Organizó un reto de recoger patatas durante el Ace Fest.',
      chatBridge: 'Creó el sistema que conecta el chat del juego con Discord.',
      raceAnnounce:
        'Anunció la carrera de botes alternativa y presentó su recinto.',
      discordRoles:
        'Creó roles de Discord para avisar sobre problemas y caídas del servidor.',
      technicalLecture:
        'Anunció la primera charla técnica sobre servidores e Internet.',
      summerStall:
        'Anunció que tendría un puesto en el Festival de Verano de 2022.',
    },
    boatCourse:
      'Construyó el circuito anunciado como sede de la carrera de botes alternativa.',
    festival: {
      title: 'Quienes hicieron posible el festival de verano',
      description:
        'Los jugadores se repartieron la preparación de los fuegos artificiales, las carreras, el golf y el PvP.',
      link: 'Agradecimientos tras el festival',
    },
    checkedDate: 'Al {date}',
    unscheduled: 'Fecha sin anunciar',
    status: {
      postponed: 'Aplazado',
      held: 'Celebrado',
      ended: 'Prueba finalizada',
      mentioned: 'Mencionado',
      planned: 'Plan anunciado',
      proposals: 'Se aceptan propuestas',
    },
    roadmapDetails: {
      contentServerBeta: {
        title: 'Beta abierta del servidor de contenidos',
        description:
          'La beta abierta se anunció para el 3 al 11 de octubre, con Duel y Fishing disponibles para probar.',
        link: 'Fechas de la beta y aviso de cierre',
      },
      trickOrRun: {
        title: 'Trick-or-run',
        description:
          'En este evento de otoño, los jugadores reunieron y entregaron objetos específicos.',
        link: 'Resultados del evento',
      },
      witherFestival: {
        title: 'Festival del Wither',
        description:
          'El informe de resultados de Trick-or-run del 9 de noviembre anunció el aplazamiento.',
        link: 'Aviso de aplazamiento',
      },
      winterEvent: {
        title: 'Evento de invierno',
        description:
          'El informe de noviembre mencionó un posible gran evento de invierno y la intención de consultar a los jugadores sobre las fechas.',
        link: 'Informe que menciona el evento de invierno',
      },
      conceptServer: {
        title: 'Propuestas de servidores temáticos',
        description:
          'Los jugadores pueden proponer nuevas formas de jugar para que las evalúe el equipo del servidor.',
        link: 'Cómo enviar una propuesta',
      },
      seasonAlphaPhaseout: {
        title: 'Cierre previsto de la temporada alfa',
        description:
          'El equipo del servidor anunció su plan de poner fin a la temporada alfa y estudia reanudar las actualizaciones de versión del servidor de supervivencia.',
        link: 'Anuncio del primer número de Ace Server News',
      },
      discordChannelReorganization: {
        title: 'Reorganización de los canales de Discord',
        description:
          'El equipo anunció que revisará los nombres y el orden de los canales. Algunos podrían archivarse.',
        link: 'Anuncio del primer número de Ace Server News',
      },
    },
  },
  pt: {
    navigation: 'Nesta página',
    contributors: 'Colaboradores',
    roadmap: 'Roteiro',
    history: 'Histórico de atividades',
    playerName: 'ID do Minecraft',
    skinAlt: 'Rosto da skin de Minecraft de {name}',
    discordPostLink: 'Publicação original no Discord',
    recordingLink: 'Gravação oficial',
    discordNote:
      'Entre no servidor oficial do Discord para ler as publicações.',
    profileDetails: {
      timeTrialRulesOisiisyouyu:
        'Concordou no chat do jogo em ajudar a elaborar as regras de uma prova contra o relógio.',
      endExpeditionHelpLua:
        'Perguntou no chat do jogo se precisavam de ajuda antes de serem compartilhadas as fotos da incursão no End.',
      mazeMaterialsMaikel:
        'Planejou um labirinto de acácia e pediu ajuda para reunir troncos.',
      winterSnowballYMDa3:
        'Jogou pela equipe vermelha na batalha de bolas de neve do evento de fim de ano.',
      winterSnowballCoiny:
        'Jogou pela equipe vermelha na batalha de bolas de neve do evento de fim de ano.',
      summerEventDecidingMatch:
        'Entrou como substituto da equipe de magia no evento de verão do Ace Festival e venceu a partida decisiva.',
      railPassageSpace:
        'Ofereceu-se para reservar espaço para uma passagem no projeto da base ferroviária.',
      gunpowderGathering: 'Pediu ajuda para juntar pólvora no jogo.',
      mapArtShowcase:
        'Apresentou no jogo uma grande obra de arte feita com mapas do Minecraft.',
      springFestivalPvpFinalist:
        'Ficou em segundo lugar na Copa PvP do segundo Ace Festival e comentou a final após a partida.',
      cityHallPhotography:
        'Fotografou a prefeitura para a matéria do clube de fotografia do Aceserver.',
      facilityGuide:
        'Compartilhou um guia para chegar à farm de aranhas e à área de mineração do Nether.',
      buildingMaterialSupport:
        'Forneceu materiais no jogo para ajudar no trabalho coletivo.',
      largeHouseProposal:
        'Sugeriu que os jogadores construíssem juntos uma casa grande.',
      pvFilmingPhoto:
        'Seu nome no jogo aparece em uma foto compartilhada da gravação do vídeo promocional do mundo antigo.',
      lobbyBuildAndPhotography:
        'Ajudou a construir o lobby e tirou as fotos usadas na matéria do clube de fotografia.',
      casinoConstruction:
        'Ajudou a construir o POCKET ACES CASINO e foi apresentado como subgerente na matéria do clube de fotografia.',
      archiveRoomPhoto:
        'Compartilhou uma foto de uma sala cheia de baús para o arquivo de paisagens do Aceserver.',
      welcomeAutomationProposal:
        'Propôs uma forma de reconhecer quem entrava pela primeira vez no servidor e automatizar as boas-vindas.',
      betweenTowerNoneViolet:
        'Foi citado entre os primeiros integrantes do Between Tower, grupo voltado à arte em pixels.',
      betweenTowerTaisa68:
        'Foi citado entre os primeiros integrantes do Between Tower, grupo voltado à arte em pixels.',
      betweenTowerFlare1011:
        'Foi citado entre os primeiros integrantes do Between Tower, grupo voltado à arte em pixels.',
      circuitBuildingIdeas:
        'Pediu no chat do jogo sugestões de construções para dois terrenos livres no circuito.',
      kotaNightGuide:
        'Explicou no bate-papo do jogo como dormir fazia a noite passar naquela época.',
      yokaiAlleyStories:
        'Pediu histórias de terror para o Beco Yokai enquanto ele estava em construção.',
      guiEarlyCommandHelp:
        'Explicou no bate-papo do jogo como escrever o comando para obter a cabeça de um jogador.',
      cokkaRecreationContest:
        'Participou do concurso de recriação de construções do Tsunagu ASF e apareceu nos resultados.',
      hattRecreationContest:
        'Ficou em segundo lugar no concurso de recriação de construções do Tsunagu ASF.',
      harubiePveMap:
        'Criou um mapa PvE que foi disponibilizado para download em uma conversa pública.',
      sinzinRecreationContest:
        'Entrou no concurso de recriação de construções do Tsunagu ASF após o início e apareceu nos resultados.',
      summerFestivalProgram:
        'Divulgou o programa da festa de verão de 2022, incluindo o fogo de artifício e a exibição do vídeo promocional.',
      summerFireworksPreparation:
        'Ajudou a preparar o fogo de artifício da festa de verão de 2024 e informou que as três primeiras filas estavam prontas.',
      summerFireworksSupport:
        'Ajudou a preparar os foguetes maiores da festa de verão de 2024 e recebeu o agradecimento de miin2000.',
      gameShortcut:
        'Construiu um atalho no jogo e compartilhou uma imagem do caminho pronto.',
      earlyLibraBuild:
        'Relatou no chat do jogo o fim de uma construção nos primeiros meses do servidor.',
      readingCafe:
        'Construiu em Ekichika um café onde os visitantes podiam ler livros.',
      summerGroupPhoto:
        'Convidou os jogadores a participar da foto em grupo do festival de verão.',
      newAmagiMainLine:
        'Anunciou no quadro público a abertura da nova linha principal da Ferrovia Amagi.',
      lobbyHistoryProposal:
        'Sugeriu incluir a mudança para o novo lobby na história do mundo e recriar os lobbies anteriores.',
      treeFarmMaterials:
        'Pediu ajuda no jogo para juntar materiais para uma fazenda de árvores.',
      largeBuildRecruitment:
        'Recrutou colaboradores para uma construção de 2.000 × 2.000 no modo Criativo.',
      photoMeetup:
        'Indicou no jogo o ponto de encontro para uma foto em grupo.',
      housingWelcome:
        'Avisou no jogo que era possível construir casas perto do edifício.',
      buildingOffer: 'Ofereceu ajuda a outro jogador com uma construção.',
      pvpTesting: 'Convidou jogadores para testar uma atividade de PvP.',
      floatingIslandRules:
        'Publicou as regras do concurso de ilhas flutuantes e explicou como se inscrever.',
      animationEncoding:
        'Codificou e compartilhou no Discord uma animação de desenho em linha com a segunda metade ainda em produção.',
      harvestFestivalGuide:
        'Divulgou as regras e o calendário do Festival da Colheita de Hatt de 2023 e explicou como participar.',
      workGroup:
        'Coordenou o Grupo de Trabalho e convidou jogadores a participar.',
      netherTracks:
        'Pediu aos integrantes da construtora ajuda para instalar trilhos no Nether.',
      publicWorksGuide:
        'Apresentou no jogo a iluminação das ruas e as instalações compartilhadas do Departamento de Obras Públicas.',
      filmingSample:
        'Compartilhou um vídeo de referência e sugeriu filmar com sombras.',
      parkArchive:
        'Registrou em imagens os arredores do parque de diversões e os trilhos e portais do Nether.',
      filmingMap:
        'Marcou no mapa os andaimes e as árvores ao redor do castelo n para preparar a gravação do vídeo promocional.',
      stoneSupply:
        'Ofereceu-se para entregar pedra regularmente para uma construção.',
      stoneNeeds:
        'Explicou que uma construção precisava de bastante material de pedra.',
      dungeonFloors:
        'Explicou como foi dividido por pisos o trabalho de construção de uma masmorra.',
      monorailLoop:
        'Anunciou que a linha 1 do Monocarril Ace tinha sido concluída como linha circular.',
      pvpRecruitment:
        'Convidou jogadores no jogo para um torneio PvP com prémios.',
      potatoChallenge:
        'Realizou um desafio de apanhar batatas durante o Ace Fest.',
      chatBridge: 'Criou o sistema que conecta o chat do jogo ao Discord.',
      raceAnnounce:
        'Anunciou a corrida alternativa de barcos e apresentou a pista.',
      discordRoles:
        'Criou cargos no Discord para avisar sobre problemas e quedas do servidor.',
      technicalLecture:
        'Anunciou a primeira palestra técnica sobre servidores e internet.',
      summerStall:
        'Anunciou que teria uma barraca no Festival de Verão de 2022.',
    },
    boatCourse:
      'Construiu a pista anunciada como local da corrida alternativa de barcos.',
    festival: {
      title: 'Quem fez o festival de verão acontecer',
      description:
        'Jogadores dividiram a preparação dos fogos de artifício, das corridas, do golfe e do PvP.',
      link: 'Agradecimentos após o festival',
    },
    checkedDate: 'Em {date}',
    unscheduled: 'Data ainda não anunciada',
    status: {
      postponed: 'Adiado',
      held: 'Realizado',
      ended: 'Teste encerrado',
      mentioned: 'Mencionado',
      planned: 'Plano anunciado',
      proposals: 'Aberto a propostas',
    },
    roadmapDetails: {
      contentServerBeta: {
        title: 'Beta aberta do servidor de conteúdo',
        description:
          'A beta aberta foi anunciada para 3 a 11 de outubro, com Duel e Fishing disponíveis para testar.',
        link: 'Datas da beta e aviso de encerramento',
      },
      trickOrRun: {
        title: 'Trick-or-run',
        description:
          'Neste evento de outono, os jogadores coletaram e entregaram itens específicos.',
        link: 'Resultados do evento',
      },
      witherFestival: {
        title: 'Festival do Wither',
        description:
          'O relatório de resultados do Trick-or-run de 9 de novembro anunciou o adiamento.',
        link: 'Aviso de adiamento',
      },
      winterEvent: {
        title: 'Evento de inverno',
        description:
          'A publicação de novembro mencionou um possível grande evento de inverno e a intenção de consultar os jogadores sobre as datas.',
        link: 'Publicação que menciona o evento de inverno',
      },
      conceptServer: {
        title: 'Propostas de servidores temáticos',
        description:
          'Jogadores podem sugerir novas formas de jogar para a equipe do servidor avaliar.',
        link: 'Como enviar uma proposta',
      },
      seasonAlphaPhaseout: {
        title: 'Encerramento previsto da temporada alfa',
        description:
          'A equipe anunciou o plano de encerrar a temporada alfa e avalia retomar as atualizações de versão do servidor de sobrevivência.',
        link: 'Anúncio da primeira edição do Ace Server News',
      },
      discordChannelReorganization: {
        title: 'Reorganização dos canais do Discord',
        description:
          'A equipe anunciou que vai revisar os nomes e a ordem dos canais. Alguns poderão ser arquivados.',
        link: 'Anúncio da primeira edição do Ace Server News',
      },
    },
  },
  fr: {
    navigation: 'Sur cette page',
    contributors: 'Contributeurs',
    roadmap: 'Feuille de route',
    history: 'Historique des activités',
    playerName: 'ID Minecraft',
    skinAlt: 'Visage du skin Minecraft de {name}',
    discordPostLink: 'Publication originale sur Discord',
    recordingLink: 'Enregistrement officiel',
    discordNote:
      'Rejoignez le serveur Discord officiel pour lire les publications.',
    profileDetails: {
      timeTrialRulesOisiisyouyu:
        'A accepté dans le chat du jeu de participer à la rédaction des règles du contre-la-montre.',
      endExpeditionHelpLua:
        'A demandé dans le chat du jeu si quelqu’un avait besoin d’aide avant le partage des photos de l’expédition dans l’End.',
      mazeMaterialsMaikel:
        'A prévu un labyrinthe en acacia et a demandé de l’aide pour réunir des bûches.',
      winterSnowballYMDa3:
        'A joué dans l’équipe rouge lors de la bataille de boules de neige de l’événement de fin d’année.',
      winterSnowballCoiny:
        'A joué dans l’équipe rouge lors de la bataille de boules de neige de l’événement de fin d’année.',
      summerEventDecidingMatch:
        'A remplacé un joueur du camp de la magie lors de l’événement d’été de l’Ace Festival et a remporté le match décisif.',
      railPassageSpace:
        'A proposé de réserver de la place pour un passage de liaison dans le projet de pôle ferroviaire.',
      gunpowderGathering:
        'A demandé de l’aide pour récolter de la poudre à canon dans le jeu.',
      mapArtShowcase:
        'A présenté dans le jeu une grande œuvre réalisée avec des cartes de Minecraft.',
      springFestivalPvpFinalist:
        'A terminé deuxième de la Coupe PvP du deuxième Ace Festival et est revenu sur la finale après le match.',
      cityHallPhotography:
        'A photographié la mairie pour l’article du club photo d’Aceserver.',
      facilityGuide:
        'A partagé un guide pour rejoindre la ferme à araignées et la zone de minage du Nether.',
      buildingMaterialSupport:
        'A fourni des matériaux dans le jeu pour aider aux travaux collectifs.',
      largeHouseProposal:
        'A proposé de construire ensemble une grande maison dans le jeu.',
      pvFilmingPhoto:
        'Son nom en jeu apparaît sur une photo partagée du tournage de la vidéo promotionnelle de l’ancien monde.',
      lobbyBuildAndPhotography:
        'A participé à la construction du lobby et pris les photos utilisées dans l’article du club de photographie.',
      casinoConstruction:
        'A participé à la construction du POCKET ACES CASINO et a été présenté comme responsable adjoint dans l’article du club.',
      archiveRoomPhoto:
        'A partagé une photo d’une salle bordée de coffres pour les archives des paysages d’Aceserver.',
      welcomeAutomationProposal:
        'A proposé un moyen de reconnaître les nouveaux joueurs et d’automatiser leur accueil.',
      betweenTowerNoneViolet:
        'Figure parmi les premiers membres de Between Tower, un groupe consacré au pixel art.',
      betweenTowerTaisa68:
        'Figure parmi les premiers membres de Between Tower, un groupe consacré au pixel art.',
      betweenTowerFlare1011:
        'Figure parmi les premiers membres de Between Tower, un groupe consacré au pixel art.',
      circuitBuildingIdeas:
        'A sollicité dans le chat du jeu des idées de construction pour deux parcelles libres du circuit.',
      kotaNightGuide:
        'A expliqué dans le chat du jeu comment le fait de dormir permettait à l’époque de passer la nuit.',
      yokaiAlleyStories:
        'A invité les joueurs à proposer des histoires de fantômes pour la ruelle des yōkai, alors en construction.',
      guiEarlyCommandHelp:
        'A expliqué dans le chat du jeu comment écrire la commande pour obtenir une tête de joueur.',
      cokkaRecreationContest:
        'A participé au concours de reproduction de constructions du Tsunagu ASF et figure dans les résultats.',
      hattRecreationContest:
        'A terminé deuxième du concours de reproduction de constructions du Tsunagu ASF.',
      harubiePveMap:
        'A créé une carte PvE mise à disposition dans un fil public.',
      sinzinRecreationContest:
        'A rejoint le concours de reproduction de constructions du Tsunagu ASF après son lancement et figure dans les résultats.',
      summerFestivalProgram:
        'A annoncé le programme du festival d’été 2022, dont le feu d’artifice et la projection de la vidéo promotionnelle.',
      summerFireworksPreparation:
        'A aidé à préparer le feu d’artifice du festival d’été 2024 et a indiqué que les trois premières rangées étaient prêtes.',
      summerFireworksSupport:
        'A aidé à préparer les gros feux d’artifice du festival d’été 2024 et a reçu les remerciements de miin2000.',
      gameShortcut:
        'A construit un raccourci dans le jeu et partagé une image du passage terminé.',
      earlyLibraBuild:
        'A annoncé dans le chat du jeu la fin d’une construction aux débuts du serveur.',
      readingCafe:
        'A aménagé à Ekichika un café où les visiteurs pouvaient lire des livres.',
      summerGroupPhoto:
        'A invité les joueurs à participer à la photo de groupe du festival d’été.',
      newAmagiMainLine:
        'A annoncé sur le tableau public l’ouverture de la nouvelle ligne principale du chemin de fer d’Amagi.',
      lobbyHistoryProposal:
        'A proposé d’intégrer le déménagement vers le nouveau hall à l’histoire du monde et de recréer les anciens halls.',
      treeFarmMaterials:
        'A demandé dans le jeu de l’aide pour réunir des matériaux destinés à une ferme d’arbres.',
      largeBuildRecruitment:
        'A recruté des volontaires pour une construction de 2 000 × 2 000 en mode Créatif.',
      photoMeetup:
        'A indiqué dans le jeu où se réunir pour une photo de groupe.',
      housingWelcome:
        'A précisé dans le jeu que les joueurs pouvaient construire des maisons près du bâtiment.',
      buildingOffer:
        'A proposé son aide à un autre joueur pour une construction.',
      pvpTesting: 'A recruté des joueurs pour tester une activité PvP.',
      floatingIslandRules:
        'A publié les règles du concours d’îles flottantes et expliqué comment s’inscrire.',
      animationEncoding:
        'A encodé et partagé sur Discord une animation au trait dont la seconde moitié était encore en cours.',
      harvestFestivalGuide:
        'A annoncé les règles et les dates de la Fête des récoltes de Hatt 2023 et expliqué comment y participer.',
      workGroup:
        "A dirigé l'équipe de travaux et invité des joueurs à la rejoindre.",
      netherTracks:
        "A demandé aux membres de l'entreprise de construction d'aider à poser des voies dans le Nether.",
      publicWorksGuide:
        'A présenté en jeu les lampadaires et les installations communes du service des travaux publics.',
      filmingSample:
        'A partagé une vidéo de référence et proposé de filmer avec les ombres activées.',
      parkArchive:
        'A documenté en images les environs du parc d’attractions ainsi que des rails et des portails du Nether.',
      filmingMap:
        'A indiqué sur une carte les échafaudages et les arbres autour du château n en vue du tournage de la vidéo promotionnelle.',
      stoneSupply:
        'A proposé de livrer régulièrement de la pierre pour une construction.',
      stoneNeeds:
        'A expliqué qu’une construction nécessitait beaucoup de matériaux en pierre.',
      dungeonFloors:
        'A expliqué comment les personnes qui construisaient un donjon s’étaient réparti les étages.',
      monorailLoop:
        'A annoncé l’achèvement de la ligne 1 du monorail Ace sous forme de boucle.',
      pvpRecruitment:
        'A invité les joueurs en jeu à participer à un tournoi PvP doté de prix.',
      potatoChallenge:
        'A organisé un défi de récolte de pommes de terre pendant l’Ace Fest.',
      chatBridge: 'A créé le système qui relie le chat du jeu à Discord.',
      raceAnnounce:
        'A annoncé la course de bateaux de remplacement et présenté son parcours.',
      discordRoles:
        'A créé des rôles Discord pour signaler les problèmes et les arrêts du serveur.',
      technicalLecture:
        'A annoncé la première présentation technique sur les serveurs et Internet.',
      summerStall: 'A annoncé la tenue d’un stand au festival d’été de 2022.',
    },
    boatCourse:
      'A construit le parcours annoncé pour la course de bateaux de remplacement.',
    festival: {
      title: 'Les personnes derrière le festival d’été',
      description:
        'Les joueurs se sont partagé la préparation des feux d’artifice, des courses, du golf et du PvP.',
      link: 'Remerciements après le festival',
    },
    checkedDate: 'Au {date}',
    unscheduled: 'Date non annoncée',
    status: {
      postponed: 'Reporté',
      held: 'Terminé',
      ended: 'Test terminé',
      mentioned: 'Évoqué',
      planned: 'Projet annoncé',
      proposals: 'Propositions ouvertes',
    },
    roadmapDetails: {
      contentServerBeta: {
        title: 'Bêta ouverte du serveur de contenu',
        description:
          'La bêta ouverte était prévue du 3 au 11 octobre et permettait d’essayer Duel et Fishing.',
        link: 'Dates de la bêta et avis de clôture',
      },
      trickOrRun: {
        title: 'Trick-or-run',
        description:
          'Lors de cet événement d’automne, les joueurs ont récolté et livré des objets précis.',
        link: 'Résultats de l’événement',
      },
      witherFestival: {
        title: 'Festival du Wither',
        description:
          'Le compte rendu du Trick-or-run du 9 novembre a annoncé le report.',
        link: 'Annonce du report',
      },
      winterEvent: {
        title: 'Événement d’hiver',
        description:
          'Le compte rendu de novembre a évoqué la possibilité d’un grand événement d’hiver et prévu de consulter les joueurs sur les dates.',
        link: 'Compte rendu évoquant l’événement d’hiver',
      },
      conceptServer: {
        title: 'Proposer un serveur thématique',
        description:
          'Les joueurs peuvent proposer de nouvelles façons de jouer à l’équipe du serveur.',
        link: 'Comment soumettre une proposition',
      },
      seasonAlphaPhaseout: {
        title: 'Fin prévue de la saison alpha',
        description:
          'L’équipe a annoncé son intention de mettre fin à la saison alpha et envisage de reprendre les mises à jour de version du serveur de survie.',
        link: 'Annonce du premier numéro d’Ace Server News',
      },
      discordChannelReorganization: {
        title: 'Réorganisation des salons Discord',
        description:
          'L’équipe a annoncé que les noms et l’ordre des salons seraient revus. Certains salons pourraient être archivés.',
        link: 'Annonce du premier numéro d’Ace Server News',
      },
    },
  },
  ko: {
    navigation: '이 페이지의 목차',
    contributors: '기여자',
    roadmap: '로드맵',
    history: '활동 기록',
    playerName: 'Minecraft ID',
    skinAlt: '{name}의 Minecraft 스킨 얼굴',
    discordPostLink: 'Discord 원문',
    recordingLink: '공식 녹화',
    discordNote: '공식 Discord 서버에 가입하면 게시물을 읽을 수 있습니다.',
    profileDetails: {
      timeTrialRulesOisiisyouyu:
        '게임 내 채팅에서 타임 어택 규칙을 함께 만들자는 제안에 동의했습니다.',
      endExpeditionHelpLua:
        '엔드 공략 사진이 공유되기 전에 게임 내 채팅에서 도움이 필요한지 물었습니다.',
      mazeMaterialsMaikel:
        '아카시아 미로를 계획하고 원목을 모으는 데 도움을 요청했습니다.',
      winterSnowballYMDa3: '연말 행사 눈싸움에 빨간 팀 선수로 참가했습니다.',
      winterSnowballCoiny: '연말 행사 눈싸움에 빨간 팀 선수로 참가했습니다.',
      summerEventDecidingMatch:
        '에이스 페스티벌 여름 행사에서 마법 팀의 교체 선수로 출전해 최종 승부를 가른 경기에서 이겼습니다.',
      railPassageSpace:
        '철도 거점 계획에서 연결 통로를 만들 공간을 확보하겠다고 했습니다.',
      gunpowderGathering:
        '게임 안에서 화약을 모으는 일을 도와 달라고 요청했습니다.',
      mapArtShowcase:
        'Minecraft 지도를 활용해 만든 큰 지도 그림을 게임에서 소개했습니다.',
      springFestivalPvpFinalist:
        '제2회 에이스 페스 PvP 컵에서 준우승하고 경기 후 결승전을 돌아봤습니다.',
      cityHallPhotography:
        '에이스서버 사진부의 시청 소개 글에 들어갈 사진을 촬영했습니다.',
      facilityGuide:
        '거미 트랩과 네더 채굴장으로 가는 길을 정리한 자료를 공유했습니다.',
      buildingMaterialSupport:
        '게임 안에서 재료를 제공해 공동 작업을 도왔습니다.',
      largeHouseProposal: '게임 안에서 함께 큰 집을 짓자고 제안했습니다.',
      pvFilmingPhoto:
        '옛 월드 홍보 영상 촬영 모임에서 공유된 사진에 게임 내 이름이 보입니다.',
      lobbyBuildAndPhotography:
        '로비 건축에 참여했고 사진부 기사에 실린 사진을 촬영했습니다.',
      casinoConstruction:
        'POCKET ACES CASINO 제작에 참여했고 사진부 기사에서 부지배인으로 소개되었습니다.',
      archiveRoomPhoto:
        '‘에이스서버 백경’에 상자가 늘어선 방의 사진을 공유했습니다.',
      welcomeAutomationProposal:
        '서버에 처음 접속한 플레이어를 감지해 환영 안내를 자동화하는 방법을 제안했습니다.',
      betweenTowerNoneViolet:
        '픽셀 아트를 중심으로 활동하는 Between Tower의 초기 멤버로 소개되었습니다.',
      betweenTowerTaisa68:
        '픽셀 아트를 중심으로 활동하는 Between Tower의 초기 멤버로 소개되었습니다.',
      betweenTowerFlare1011:
        '픽셀 아트를 중심으로 활동하는 Between Tower의 초기 멤버로 소개되었습니다.',
      circuitBuildingIdeas:
        '게임 채팅에서 서킷의 빈 부지 두 곳에 지을 건축물의 아이디어를 모집했습니다.',
      kotaNightGuide:
        '당시 게임 채팅에서 잠을 자면 밤을 건너뛸 수 있는 방식을 안내했습니다.',
      yokaiAlleyStories: '건축 중이던 요괴 골목에서 읽을 괴담을 모집했습니다.',
      guiEarlyCommandHelp:
        '게임 채팅에서 플레이어 머리를 얻는 명령어를 어떻게 작성하는지 안내했습니다.',
      cokkaRecreationContest:
        'Tsunagu ASF의 건축 재현 대회에 참가해 결과 발표에 이름이 올랐습니다.',
      hattRecreationContest:
        'Tsunagu ASF의 건축 재현 대회에서 2위를 차지했습니다.',
      harubiePveMap:
        'PvE 맵을 제작했고 공개 스레드에 다운로드 파일이 공유됐습니다.',
      sinzinRecreationContest:
        'Tsunagu ASF의 건축 재현 대회에 중간부터 참가했고 결과 발표에 이름이 올랐습니다.',
      summerFestivalProgram:
        '2022년 여름 축제에서 불꽃놀이와 홍보 영상 시사회 등 당일 프로그램을 안내했습니다.',
      summerFireworksPreparation:
        '2024년 여름 축제의 불꽃놀이 준비를 돕고 첫 세 줄의 준비를 마쳤다고 알렸습니다.',
      summerFireworksSupport:
        '2024년 여름 축제에서 대형 폭죽을 준비하는 데 도움을 주었고, miin2000이 감사를 전했습니다.',
      gameShortcut:
        '게임 속 지름길을 만들고 완성한 모습의 사진을 공유했습니다.',
      earlyLibraBuild:
        '서버 개설 초기에 게임 채팅으로 건축물의 완공을 알렸습니다.',
      readingCafe: '에키치카에 방문객이 책을 읽을 수 있는 카페를 지었습니다.',
      summerGroupPhoto:
        '게임 안에서 여름 축제 단체 기념사진에 참여할 사람을 모집했습니다.',
      newAmagiMainLine:
        '공개 게시판에서 아마기 철도 신아마기 본선 개통을 알렸습니다.',
      lobbyHistoryProposal:
        '새 로비로 이사하는 과정을 세계관에 담고 역대 로비를 재현하자고 제안했습니다.',
      treeFarmMaterials:
        '게임 안에서 나무 농장에 필요한 재료를 함께 모아 달라고 요청했습니다.',
      largeBuildRecruitment:
        '크리에이티브 모드에서 진행 중인 2,000×2,000 규모의 건축에 함께할 사람을 모집했습니다.',
      photoMeetup: '게임 안에서 단체 기념사진을 찍을 집결 장소를 안내했습니다.',
      housingWelcome:
        '게임 안에서 건물 근처에 집을 지어도 된다고 안내했습니다.',
      buildingOffer: '다른 참가자에게 건축을 돕겠다고 제안했습니다.',
      pvpTesting: 'PvP 콘텐츠를 시험해 볼 참가자를 모집했습니다.',
      floatingIslandRules:
        '떠 있는 섬 콘테스트의 규칙을 정리하고 참가 신청 방법을 안내했습니다.',
      animationEncoding:
        '후반부가 미완성인 선화 애니메이션을 인코딩해 Discord에 공유했습니다.',
      harvestFestivalGuide:
        '2023년 Hatt 대수확제의 규칙과 일정을 알리고 참가 방법을 안내했습니다.',
      workGroup: '작업부를 운영하고 함께 작업할 플레이어를 모집했습니다.',
      netherTracks:
        '건설 회사 멤버들에게 네더 선로를 놓는 데 도움을 요청했습니다.',
      publicWorksGuide:
        '게임에서 공공사업부의 가로등과 공용 시설 정비 활동을 소개했습니다.',
      filmingSample:
        '참고 영상을 공유하고 그림자 효과를 켠 촬영을 제안했습니다.',
      parkArchive:
        '놀이공원 주변과 네더의 철도 및 포털을 이미지로 기록했습니다.',
      filmingMap:
        '홍보 영상 촬영을 준비하며 n성 주변의 발판과 나무 위치를 지도에 표시했습니다.',
      stoneSupply: '건축을 위해 돌을 정기적으로 가져다주겠다고 제안했습니다.',
      stoneNeeds: '건축에 석재가 많이 필요하다고 설명했습니다.',
      dungeonFloors:
        '여러 사람이 던전을 공동 제작하며 층마다 담당을 나눴다고 설명했습니다.',
      monorailLoop: '에이스 모노레일 1호선이 순환선으로 완성됐다고 알렸습니다.',
      pvpRecruitment:
        '상품이 있는 PvP 대회의 참가자를 게임 안에서 모집했습니다.',
      potatoChallenge: '에이스 페스티벌에서 감자 모으기 행사를 진행했습니다.',
      chatBridge: '게임 안의 채팅과 Discord를 연동하는 시스템을 만들었습니다.',
      raceAnnounce: '대체 보트 경주를 공지하고 경기장을 안내했습니다.',
      discordRoles: '문제나 서버 중단을 알리는 Discord 역할을 만들었습니다.',
      technicalLecture:
        '서버와 인터넷을 주제로 한 첫 기술 강연을 안내했습니다.',
      summerStall: '2022년 여름 축제에 부스를 연다고 안내했습니다.',
    },
    boatCourse: '대체 보트 경주의 경기장으로 안내된 코스를 지었습니다.',
    festival: {
      title: '여름 축제를 만든 사람들',
      description:
        '플레이어들이 불꽃놀이, 서킷 경주, 골프, PvP 준비를 나누어 맡았습니다.',
      link: '축제 후기와 감사 인사',
    },
    checkedDate: '{date} 기준',
    unscheduled: '일정 미발표',
    status: {
      postponed: '연기',
      held: '개최 완료',
      ended: '테스트 종료',
      mentioned: '언급됨',
      planned: '방침 발표',
      proposals: '제안 접수',
    },
    roadmapDetails: {
      contentServerBeta: {
        title: '콘텐츠 서버 오픈 베타',
        description:
          '10월 3일부터 11일까지 Duel과 Fishing을 체험할 수 있는 오픈 베타가 안내되었습니다.',
        link: '베타 일정 및 종료 공지',
      },
      trickOrRun: {
        title: 'Trick-or-run',
        description: '지정된 아이템을 모아 제출하는 가을 이벤트를 열었습니다.',
        link: '이벤트 결과',
      },
      witherFestival: {
        title: '위더 축제',
        description: '11월 9일 Trick-or-run 결과 보고에서 연기가 공지됐습니다.',
        link: '연기 공지',
      },
      winterEvent: {
        title: '겨울 이벤트',
        description:
          '11월 결과 보고에서 대규모 겨울 이벤트의 가능성을 언급하고, 참가하기 좋은 날짜를 조사할 계획을 밝혔습니다.',
        link: '겨울 이벤트가 언급된 보고',
      },
      conceptServer: {
        title: '콘셉트 서버 제안',
        description:
          '플레이어가 새로운 플레이 방식을 제안하면 운영팀이 내용을 검토합니다.',
        link: '제안 방법 안내',
      },
      seasonAlphaPhaseout: {
        title: '시즌 알파 운영 종료 방침',
        description:
          '운영진은 시즌 알파의 운영을 종료할 방침을 발표했으며 생활 서버의 버전 업데이트 재개를 검토 중입니다.',
        link: 'Ace Server News 창간호 공개 안내',
      },
      discordChannelReorganization: {
        title: 'Discord 채널 개편',
        description:
          '운영진은 채널의 이름과 순서를 개편할 방침을 발표했습니다. 일부 채널은 보관 처리될 수 있습니다.',
        link: 'Ace Server News 창간호 공개 안내',
      },
    },
  },
  de: {
    navigation: 'Auf dieser Seite',
    contributors: 'Mitwirkende',
    roadmap: 'Roadmap',
    history: 'Chronik',
    playerName: 'Minecraft-ID',
    skinAlt: 'Gesicht des Minecraft-Skins von {name}',
    discordPostLink: 'Originalbeitrag auf Discord',
    recordingLink: 'Offizielle Aufzeichnung',
    discordNote:
      'Tritt dem offiziellen Discord-Server bei, um die Beiträge zu lesen.',
    profileDetails: {
      timeTrialRulesOisiisyouyu:
        'Stimmte im Spielchat dem Vorschlag zu, gemeinsam Regeln für ein Zeitfahren zu erstellen.',
      endExpeditionHelpLua:
        'Fragte im Spielchat, ob Hilfe gebraucht werde, bevor die Fotos von der Expedition ins Ende geteilt wurden.',
      mazeMaterialsMaikel:
        'Plante ein Labyrinth aus Akazienholz und bat um Hilfe beim Sammeln von Stämmen.',
      winterSnowballYMDa3:
        'Trat bei der Schneeballschlacht zum Jahresende für das rote Team an.',
      winterSnowballCoiny:
        'Trat bei der Schneeballschlacht zum Jahresende für das rote Team an.',
      summerEventDecidingMatch:
        'Trat beim Sommerevent des Ace Festivals als Ersatz für das Magieteam an und gewann das entscheidende Match.',
      railPassageSpace:
        'Bot an, im geplanten Eisenbahnknoten Platz für einen Verbindungsgang zu reservieren.',
      gunpowderGathering:
        'Bat im Spiel um Hilfe beim Sammeln von Schwarzpulver.',
      mapArtShowcase:
        'Zeigte im Spiel ein großes Kunstwerk, das mit Minecraft-Karten gestaltet war.',
      springFestivalPvpFinalist:
        'Belegte beim PvP-Cup des zweiten Ace Festivals den zweiten Platz und sprach anschließend über das Finale.',
      cityHallPhotography:
        'Fotografierte das Rathaus für den Beitrag des Aceserver-Fotoclubs.',
      facilityGuide:
        'Teilte eine Wegbeschreibung zur Spinnenfarm und zum Abbaugebiet im Nether.',
      buildingMaterialSupport:
        'Stellte im Spiel Materialien für die gemeinsame Arbeit bereit.',
      largeHouseProposal:
        'Schlug vor, gemeinsam ein großes Haus im Spiel zu bauen.',
      pvFilmingPhoto:
        'Der Spielername ist auf einem geteilten Foto vom Dreh des Werbevideos der alten Welt zu sehen.',
      lobbyBuildAndPhotography:
        'Half beim Bau der Lobby und nahm die Bilder für den Artikel des Fotoclubs auf.',
      casinoConstruction:
        'Half beim Bau des POCKET ACES CASINO und wurde im Artikel des Fotoclubs als stellvertretender Leiter vorgestellt.',
      archiveRoomPhoto:
        'Teilte ein Foto eines Raums voller Truhen für das Landschaftsarchiv von Aceserver.',
      welcomeAutomationProposal:
        'Schlug vor, neue Spieler beim ersten Beitritt zu erkennen und ihre Begrüßung zu automatisieren.',
      betweenTowerNoneViolet:
        'Wurde als frühes Mitglied von Between Tower vorgestellt, einer Gruppe für Pixelkunst.',
      betweenTowerTaisa68:
        'Wurde als frühes Mitglied von Between Tower vorgestellt, einer Gruppe für Pixelkunst.',
      betweenTowerFlare1011:
        'Wurde als frühes Mitglied von Between Tower vorgestellt, einer Gruppe für Pixelkunst.',
      circuitBuildingIdeas:
        'Sammelte im Spielchat Bauideen für zwei freie Grundstücke an der Rennstrecke.',
      kotaNightGuide:
        'Erklärte im Spielchat, wie man damals durch Schlafen die Nacht übersprang.',
      yokaiAlleyStories:
        'Sammelte Gruselgeschichten für die Yokai-Gasse, die sich damals im Bau befand.',
      guiEarlyCommandHelp:
        'Erklärte im Spielchat, wie man einen Befehl schreibt, um einen Spielerkopf zu erhalten.',
      cokkaRecreationContest:
        'Nahm beim Tsunagu ASF am Wettbewerb für nachgebaute Bauwerke teil und wurde in den Ergebnissen genannt.',
      hattRecreationContest:
        'Belegte beim Tsunagu ASF den zweiten Platz im Wettbewerb für nachgebaute Bauwerke.',
      harubiePveMap:
        'Erstellte eine PvE-Karte, die in einem öffentlichen Thread zum Download bereitgestellt wurde.',
      sinzinRecreationContest:
        'Stieg nach dem Start in den Wettbewerb für nachgebaute Bauwerke beim Tsunagu ASF ein und wurde in den Ergebnissen genannt.',
      summerFestivalProgram:
        'Kündigte das Programm des Sommerfests 2022 mit Feuerwerk und Vorführung des Werbevideos an.',
      summerFireworksPreparation:
        'Half beim Feuerwerk für das Sommerfest 2024 und meldete, dass die ersten drei Reihen bereit waren.',
      summerFireworksSupport:
        'Half beim Vorbereiten der großen Feuerwerkskörper für das Sommerfest 2024 und erhielt dafür Dank von miin2000.',
      gameShortcut:
        'Baute im Spiel eine Abkürzung und zeigte den fertigen Weg auf einem Bild.',
      earlyLibraBuild:
        'Meldete in der Anfangszeit des Servers im Spielchat die Fertigstellung eines Bauwerks.',
      readingCafe:
        'Baute im Bahnhofsviertel Ekichika ein Café, in dem Besucher Bücher lesen konnten.',
      summerGroupPhoto:
        'Lud die Spielenden im Spiel zum Gruppenfoto des Sommerfests ein.',
      newAmagiMainLine:
        'Kündigte im öffentlichen Discord-Brett die Eröffnung der neuen Hauptstrecke der Amagi-Bahn an.',
      lobbyHistoryProposal:
        'Schlug vor, den Umzug in die neue Lobby in die Geschichte der Welt einzubinden und frühere Lobbys nachzubauen.',
      treeFarmMaterials:
        'Bat im Spiel um Hilfe beim Sammeln von Material für eine Baumfarm.',
      largeBuildRecruitment:
        'Suchte Mitstreiter für ein Bauprojekt im Kreativmodus mit einer Größe von 2.000 × 2.000.',
      photoMeetup: 'Nannte im Spiel den Treffpunkt für ein Gruppenfoto.',
      housingWelcome:
        'Erklärte im Spiel, dass in der Nähe des Gebäudes Häuser gebaut werden durften.',
      buildingOffer:
        'Bot einem anderen Spieler an, bei einem Bauprojekt zu helfen.',
      pvpTesting: 'Suchte Spieler zum Testen eines PvP-Angebots.',
      floatingIslandRules:
        'Veröffentlichte die Regeln des Wettbewerbs für schwebende Inseln und erklärte die Anmeldung.',
      animationEncoding:
        'Kodierte eine noch nicht fertiggestellte Animation aus Strichzeichnungen und teilte sie auf Discord.',
      harvestFestivalGuide:
        'Veröffentlichte Regeln und Termine für das Hatt-Erntefest 2023 und erklärte, wie man teilnehmen konnte.',
      workGroup: 'Leitete die Arbeitsgruppe und lud Spieler zur Mitarbeit ein.',
      netherTracks:
        'Bat Mitglieder der Baufirma, beim Verlegen von Gleisen im Nether zu helfen.',
      publicWorksGuide:
        'Stellte im Spiel die Straßenbeleuchtung und Gemeinschaftseinrichtungen der Abteilung für öffentliche Arbeiten vor.',
      filmingSample:
        'Teilte eine Beispielaufnahme und schlug vor, mit aktivierten Schatten zu filmen.',
      parkArchive:
        'Dokumentierte die Umgebung des Vergnügungsparks sowie Schienen und Portale im Nether mit Bildern.',
      filmingMap:
        'Markierte für die Dreharbeiten zum Werbevideo Gerüste und Bäume rund um n Castle auf einer Karte.',
      stoneSupply: 'Bot an, regelmäßig Stein für ein Bauprojekt zu liefern.',
      stoneNeeds:
        'Erklärte, dass für ein Bauprojekt eine große Menge Stein benötigt wurde.',
      dungeonFloors:
        'Erklärte, wie sich die Mitwirkenden beim Bau eines Dungeons die Stockwerke aufteilten.',
      monorailLoop:
        'Meldete den Abschluss der Ace-Monorail-Linie 1 als Ringlinie.',
      pvpRecruitment:
        'Suchte im Spiel Teilnehmende für ein PvP-Turnier mit Preisen.',
      potatoChallenge:
        'Veranstaltete beim Ace Fest eine Aktion zum Kartoffelsammeln.',
      chatBridge:
        'Entwickelte das System, das den Spielchat mit Discord verbindet.',
      raceAnnounce:
        'Kündigte das alternative Bootsrennen an und stellte die Strecke vor.',
      discordRoles:
        'Erstellte Discord-Rollen für Meldungen über Probleme und Serverausfälle.',
      technicalLecture:
        'Kündigte den ersten technischen Vortrag über Server und das Internet an.',
      summerStall: 'Kündigte einen Stand auf dem Sommerfest 2022 an.',
    },
    boatCourse:
      'Baute die Strecke, die für das alternative Bootsrennen angekündigt wurde.',
    festival: {
      title: 'Die Menschen hinter dem Sommerfest',
      description:
        'Spieler teilten sich die Vorbereitung von Feuerwerk, Rundstreckenrennen, Golf und PvP.',
      link: 'Danksagung nach dem Fest',
    },
    checkedDate: 'Stand {date}',
    unscheduled: 'Termin noch offen',
    status: {
      postponed: 'Verschoben',
      held: 'Fand statt',
      ended: 'Test beendet',
      mentioned: 'Erwähnt',
      planned: 'Plan angekündigt',
      proposals: 'Vorschläge willkommen',
    },
    roadmapDetails: {
      contentServerBeta: {
        title: 'Offene Beta des Content-Servers',
        description:
          'Die offene Beta wurde für den 3. bis 11. Oktober angekündigt. Zum Ausprobieren standen Duel und Fishing bereit.',
        link: 'Zeitraum der Beta und Hinweis zum Testende',
      },
      trickOrRun: {
        title: 'Trick-or-run',
        description:
          'Bei diesem Herbstevent sammelten Spieler vorgegebene Gegenstände und lieferten sie ab.',
        link: 'Ergebnisse des Events',
      },
      witherFestival: {
        title: 'Wither-Fest',
        description:
          'Die Verschiebung wurde im Ergebnisbericht zu Trick-or-run vom 9. November bekannt gegeben.',
        link: 'Mitteilung zur Verschiebung',
      },
      winterEvent: {
        title: 'Winterevent',
        description:
          'Der Ergebnisbericht vom November erwähnte ein mögliches großes Winterevent und kündigte an, die Spielenden nach passenden Terminen zu fragen.',
        link: 'Bericht mit dem Hinweis auf das Winterevent',
      },
      conceptServer: {
        title: 'Vorschläge für Konzeptserver',
        description:
          'Spieler können dem Serverteam neue Spielkonzepte zur Prüfung vorschlagen.',
        link: 'So reichst du einen Vorschlag ein',
      },
      seasonAlphaPhaseout: {
        title: 'Geplantes Ende von Saison Alpha',
        description:
          'Das Serverteam hat angekündigt, den Betrieb von Saison Alpha beenden zu wollen, und prüft die Wiederaufnahme der Versionsupdates für den Survival-Server.',
        link: 'Ankündigung der ersten Ausgabe der Ace Server News',
      },
      discordChannelReorganization: {
        title: 'Neuordnung der Discord-Kanäle',
        description:
          'Das Team hat angekündigt, die Namen und die Reihenfolge der Kanäle zu überarbeiten. Einige Kanäle könnten archiviert werden.',
        link: 'Ankündigung der ersten Ausgabe der Ace Server News',
      },
    },
  },
  ru: {
    navigation: 'На этой странице',
    contributors: 'Участники',
    roadmap: 'Дорожная карта',
    history: 'Хроника',
    playerName: 'ID в Minecraft',
    skinAlt: 'Лицо скина {name} в Minecraft',
    discordPostLink: 'Исходная запись в Discord',
    recordingLink: 'Официальная запись',
    discordNote:
      'Чтобы прочитать публикации, присоединяйтесь к официальному серверу Discord.',
    profileDetails: {
      timeTrialRulesOisiisyouyu:
        'В игровом чате поддержал предложение вместе составить правила заездов на время.',
      endExpeditionHelpLua:
        'В игровом чате спросил, нужна ли помощь, до публикации фотографий вылазки в Край.',
      mazeMaterialsMaikel:
        'Запланировал лабиринт из акации и попросил помочь собрать брёвна.',
      winterSnowballYMDa3:
        'Играл за красную команду в битве снежками на мероприятии в конце года.',
      winterSnowballCoiny:
        'Играл за красную команду в битве снежками на мероприятии в конце года.',
      summerEventDecidingMatch:
        'Вышел на замену за команду магии на летнем Ace Festival и выиграл решающий матч.',
      railPassageSpace:
        'Взялся выделить место под соединительный проход в проекте железнодорожного узла.',
      gunpowderGathering: 'Попросил помочь собрать порох в игре.',
      mapArtShowcase:
        'Показал в игре большую картину, сделанную с помощью карт Minecraft.',
      springFestivalPvpFinalist:
        'Занял второе место в Кубке PvP второго Ace Festival и после боя рассказал о финале.',
      cityHallPhotography:
        'Сфотографировал ратушу для материала фотоклуба Aceserver.',
      facilityGuide:
        'Поделился описанием пути к ферме пауков и месту добычи ресурсов в Нижнем мире.',
      buildingMaterialSupport:
        'Передал материалы в игре для совместной работы.',
      largeHouseProposal: 'Предложил вместе построить в игре большой дом.',
      pvFilmingPhoto:
        'Игровое имя видно на снимке, опубликованном после съёмки рекламного ролика старого мира.',
      lobbyBuildAndPhotography:
        'Участвовал в строительстве лобби и сделал фотографии для статьи фотоклуба.',
      casinoConstruction:
        'Участвовал в строительстве POCKET ACES CASINO и был представлен в статье фотоклуба как заместитель управляющего.',
      archiveRoomPhoto:
        'Поделился снимком комнаты с рядами сундуков для архива пейзажей Aceserver.',
      welcomeAutomationProposal:
        'Предложил распознавать игроков при первом входе и автоматизировать приветствие.',
      betweenTowerNoneViolet:
        'Был представлен как один из первых участников Between Tower, группы, занимавшейся пиксель-артом.',
      betweenTowerTaisa68:
        'Был представлен как один из первых участников Between Tower, группы, занимавшейся пиксель-артом.',
      betweenTowerFlare1011:
        'Был представлен как один из первых участников Between Tower, группы, занимавшейся пиксель-артом.',
      circuitBuildingIdeas:
        'Предложил игрокам в игровом чате поделиться идеями для застройки двух свободных участков на автодроме.',
      kotaNightGuide:
        'Объяснил в игровом чате, как в то время можно было пропустить ночь с помощью сна.',
      yokaiAlleyStories:
        'Предложил игрокам прислать страшные истории для строящегося Переулка ёкаев.',
      guiEarlyCommandHelp:
        'Объяснил в игровом чате, как написать команду для получения головы игрока.',
      cokkaRecreationContest:
        'Участвовал в конкурсе воссоздания построек на Tsunagu ASF и был упомянут в итогах.',
      hattRecreationContest:
        'Занял второе место в конкурсе воссоздания построек на Tsunagu ASF.',
      harubiePveMap:
        'Создал PvE-карту, которую разместили для скачивания в открытой ветке.',
      sinzinRecreationContest:
        'Подключился к конкурсу воссоздания построек на Tsunagu ASF после его начала и был упомянут в итогах.',
      summerFestivalProgram:
        'Объявил программу летнего фестиваля 2022 года, в том числе фейерверк и показ рекламного ролика.',
      summerFireworksPreparation:
        'Помогал готовить фейерверк к летнему фестивалю 2024 года и сообщил, что первые три ряда готовы.',
      summerFireworksSupport:
        'Помогал готовить крупные фейерверки к летнему фестивалю 2024 года, за что miin2000 поблагодарил его.',
      gameShortcut:
        'Построил в игре короткий проход и поделился снимком готового маршрута.',
      earlyLibraBuild:
        'Сообщил в игровом чате о завершении постройки в первые месяцы работы сервера.',
      readingCafe:
        'Построил в районе Экичика кафе, где посетители могли читать книги.',
      summerGroupPhoto:
        'Пригласил игроков принять участие в общей фотографии летнего фестиваля.',
      newAmagiMainLine:
        'Объявил на открытой доске об открытии новой главной линии железной дороги Амаги.',
      lobbyHistoryProposal:
        'Предложил включить переезд в новое лобби в историю мира и воссоздать прежние лобби.',
      treeFarmMaterials:
        'Попросил игроков помочь собрать материалы для древесной фермы.',
      largeBuildRecruitment:
        'Искал помощников для постройки размером 2 000 × 2 000 в творческом режиме.',
      photoMeetup: 'Указал в игре место сбора для группового снимка.',
      housingWelcome:
        'Объяснил в игре, что рядом с постройкой можно возводить дома.',
      buildingOffer: 'Предложил другому игроку помощь со строительством.',
      pvpTesting: 'Пригласил игроков протестировать PvP-мероприятие.',
      floatingIslandRules:
        'Опубликовал правила конкурса летающих островов и объяснил, как подать заявку.',
      animationEncoding:
        'Закодировал рабочую версию анимации с контурными рисунками и поделился ею в Discord. Вторая половина ещё не была готова.',
      harvestFestivalGuide:
        'Объявил правила и расписание фестиваля урожая Hatt 2023 и объяснил, как принять участие.',
      workGroup:
        'Руководил рабочей группой и приглашал игроков присоединиться.',
      netherTracks:
        'Попросил участников строительной компании помочь проложить рельсы в Нижнем мире.',
      publicWorksGuide:
        'Рассказал в игре о фонарях и общих объектах, которыми занимался отдел общественных работ.',
      filmingSample:
        'Поделился примером видео и предложил снимать с включёнными тенями.',
      parkArchive:
        'Запечатлел на изображениях окрестности парка аттракционов, рельсы и порталы в Нижнем мире.',
      filmingMap:
        'При подготовке к съёмкам проморолика отметил на карте строительные леса и деревья вокруг замка n.',
      stoneSupply: 'Предложил регулярно поставлять камень для стройки.',
      stoneNeeds:
        'Объяснил, что для стройки требовалось много каменных материалов.',
      dungeonFloors:
        'Рассказал о том, как участники строительства подземелья распределили между собой этажи.',
      monorailLoop:
        'Сообщил, что первую линию монорельса Ace замкнули в кольцо.',
      pvpRecruitment: 'Пригласил игроков на PvP-турнир с призами.',
      potatoChallenge: 'Провёл на Ace Fest испытание по сбору картофеля.',
      chatBridge: 'Создал систему, которая связывает игровой чат с Discord.',
      raceAnnounce:
        'Объявил об альтернативной гонке на лодках и представил трассу.',
      discordRoles:
        'Создал роли Discord для сообщений о неполадках и остановках сервера.',
      technicalLecture:
        'Анонсировал первую техническую лекцию о серверах и Интернете.',
      summerStall:
        'Объявил об участии со своим прилавком на летнем фестивале 2022 года.',
    },
    boatCourse:
      'Построил трассу, которую объявили местом проведения альтернативной гонки на лодках.',
    festival: {
      title: 'Кто помог провести летний фестиваль',
      description:
        'Игроки разделили подготовку фейерверков, гонок, гольфа и PvP.',
      link: 'Благодарности после фестиваля',
    },
    checkedDate: 'По состоянию на {date}',
    unscheduled: 'Дата пока не объявлена',
    status: {
      postponed: 'Перенесён',
      held: 'Состоялось',
      ended: 'Тест завершён',
      mentioned: 'Упомянуто',
      planned: 'План объявлен',
      proposals: 'Приём предложений',
    },
    roadmapDetails: {
      contentServerBeta: {
        title: 'Открытая бета сервера контента',
        description:
          'Открытый тест был запланирован на 3–11 октября. На нём можно было попробовать Duel и Fishing.',
        link: 'Сроки беты и объявление о завершении',
      },
      trickOrRun: {
        title: 'Trick-or-run',
        description:
          'На этом осеннем событии игроки собирали и сдавали указанные предметы.',
        link: 'Итоги события',
      },
      witherFestival: {
        title: 'Фестиваль визера',
        description:
          'О переносе сообщили 9 ноября в публикации с итогами Trick-or-run.',
        link: 'Сообщение о переносе',
      },
      winterEvent: {
        title: 'Зимнее событие',
        description:
          'В ноябрьской публикации об итогах сообщили о возможном крупном зимнем событии и о планах опросить игроков об удобных датах.',
        link: 'Публикация с упоминанием зимнего события',
      },
      conceptServer: {
        title: 'Предложения для тематических серверов',
        description:
          'Игроки могут предлагать новые способы игры, а команда сервера рассмотрит идеи.',
        link: 'Как отправить предложение',
      },
      seasonAlphaPhaseout: {
        title: 'Планы по завершению сезона «Альфа»',
        description:
          'Команда объявила о планах прекратить работу сезона «Альфа» и рассматривает возможность возобновления обновлений версии сервера выживания.',
        link: 'Объявление о первом выпуске Ace Server News',
      },
      discordChannelReorganization: {
        title: 'Реорганизация каналов Discord',
        description:
          'Команда объявила, что пересмотрит названия и порядок каналов. Некоторые каналы могут быть отправлены в архив.',
        link: 'Объявление о первом выпуске Ace Server News',
      },
    },
  },
}
