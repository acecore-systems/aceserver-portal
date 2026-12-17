import { contributorProfiles } from './contributor-story'

// Additional names transcribed from the linked activity records. Being asked
// to help, participating, and organising are distinguished in the record.
const credits: Record<string, string> = {
  '83': 'syu_kuri_mu_',
  '229': 'edamameRex_java タケの庭',
  '231': 'タケ',
  '301': '山田',
  '347': 'End・コッカー',
  '400': 'Jagdsolid',
  '482': '枝豆 マスター',
  '517': 'Moon_666',
  '586': 'End・コッカー Merutak',
  '602': 'タケ',
  netherTracks: 'teartan Gui ゆき Yuki_0909',
  railPassageSpace: 'teartan Gui ゆき',
  gunpowderGathering: 'ヘナポン',
  betweenTowerNoneViolet:
    'Gui KotaMizuno Master_Yinfe 6nuts _Dont_Stop_ PillowKebap dont_stop izaiza naop5 Ivalaidea',
  guiEarlyCommandHelp: 'ばもし',
  readingCafe: 'ユチ',
  largeBuildRecruitment: 'てぃあ',
  treeFarmMaterials: 'Suzu',
  welcomeAutomationProposal: 'てぃあ そうすけ コタ',
  buildingMaterialSupport: '_BE_GoblinSlayer',
  buildingOffer: 'ドク',
  springFestivalPvpFinalist:
    'はっ たいぼん 株式会社帝王 KOTA-SAN Gui キツネコ Master _BE_edamameRex22',
  raceAnnounce: '赤石狂sou 株式会社帝王 タケの庭',
  parkArchive: 'taiyaki5190 はや',
  floatingIslandRules: 'はっ',
  lobbyHistoryProposal: 'はっ edamameRex_java',
  archiveRoomPhoto: 'はっ まろ',
  summerStall: 'Moon_666 Yukke',
  filmingMap:
    'ゆり あすたん だり _BE_momiji9823 inuneko7777 yukke_11 Jagdsolid KITUNEKO0605',
  timeTrialRulesOisiisyouyu: 'entoYamKalRZO64',
  monorailLoop: '枝豆',
  summerEventDecidingMatch: 'ゆり Gui はっ メル いぬねこ',
  mapArtShowcase: 'Take_no_niwa',
  harubiePveMap: 'Pluto',
  summerFireworksPreparation: 'momiji9823 おはぎ sh31415 ゆりくん タケ sekisei',
  lobbyBuildAndPhotography:
    'Yukke taibon852 BM_tsukiyurikun_ _BE_Minksecond87 Take_no_niwa',
  casinoConstruction:
    '_BE_Minksecond87 mallooo052 KITUNEKO0605 yukke_11 _BE_Zakk893 _BE_taibon0727 Lopila taibon0727',
  cityHallPhotography: 'BM_yurikun _BE_golden_cokka taiyaki5190 Harubie',
  cokkaRecreationContest: 'タケの庭 KITUNEKO0605 Harubie amya7238',
  circuitBuildingIdeas: 'izaiza',
  festival:
    'セガ リンゴポン あまぎ 新人 ジェスター ホステッチ イザイザ コッカー sh エント moon セキセイ ハルビィ ハッサン Hatt いぬねこ ふゅうや cokk',
  winterSnowballYMDa3: 'CPsinzin izaiza28 Harubie taiyaki5190 山田',
  newAmagiMainLine: 'みづがね タケの庭',
  technicalLecture: 'End・コッカー',
  endExpeditionHelpLua: 'ゴールデンコッカーサブ Yukke Weirddownpour',
}
const images = new Map<string, string>()
for (const p of contributorProfiles) {
  images.set(p.name, p.image)
  images.set(p.playerName, p.image)
}
for (const name of ['Weirddownpour', '_BE_golden_cokka'])
  images.set(name, '/uploads/contributors/' + name + '.png')
const aliases: Record<string, string> = {
  Gui: 'gui___',
  ユキ: 'Yuki_0909',
  シャリ: 'sya_ri',
  メロンパン: 'Melon_pan0223',
  ミンク: '_BE_Minksecond87',
  ゆっけ: 'yukke_11',
  メア: '株式会社帝王',
  青くなったじゃがいも: 'wawawa',
  ハチ: '_BE_kurenohachi',
  ブラキ: 'BURAKI03',
  ﾑｷﾞ: 'mugishino',
  Mugi: 'mugishino',
  Муги: 'mugishino',
  ウェンティ: 'Hosttech255',
  はっ: 'My_name_is_hatt',
  ハット: 'My_name_is_hatt',
  Hatt: 'My_name_is_hatt',
  コタ: 'MKOTA_SAN',
  'KOTA-SAN': 'MKOTA_SAN',
  yanyan: 'yanyan_fafnir',
  KITUNEKO: 'KITUNEKO0605',
  タケの庭: 'Take_no_niwa',
  ゆり: 'BM_tsukiyurikun_',
  だり: 'SPdari',
  たか: 'taka8621',
  エント: 'NocolorMercury80',
  entoYamKalRZO64: 'NocolorMercury80',
  セキセイ: 'sekisei',
  ハルビィ: 'Harubie',
  新人: 'CPsinzin',
  リンゴポン: 'ringoponn',
  あまぎ: 'Amagi_467',
  コッカー: 'golden_cokka',
  'End・コッカー': 'golden_cokka',
  moon: 'Moon_666',
  ばもし: 'bamoshi4869',
  taibon0727: '_BE_taibon0727',
  taibon852: '_BE_taibon0727',
  Master_Yinfe: 'PillowKebap',
}
// Only names already used in published credits belong here. Do not use a
// shared face, case folding or a partial spelling as proof of identity.
const playerByName = new Map<string, string>()
for (const { name, playerName } of contributorProfiles) {
  playerByName.set(name, playerName)
  playerByName.set(playerName, playerName)
}
for (const [name, target] of Object.entries(aliases)) {
  playerByName.set(name, playerByName.get(target) ?? target)
}
export function personKey(name: string) {
  return playerByName.get(name) ?? name
}
export function distinctPeople(names: string[], existing: string[] = []) {
  const seen = new Set(existing.map(personKey))
  return names.filter((name) => {
    const key = personKey(name)
    if (seen.has(key)) return false
    seen.add(key)
    return true
  })
}
const labels = new Map<string, Set<string>>()
for (const [name, player] of playerByName) {
  if (!labels.has(player)) labels.set(player, new Set([player]))
  labels.get(player)!.add(name)
}
export const nameGroups = [...labels.values()]
  .filter((group) => group.size > 1)
  .map((group) => [...group])
export function badge(name: string) {
  const image = images.get(personKey(name)) ?? images.get(name)
  const initial = name
    .replace(/^(_BE_)?_*/i, '')
    .slice(0, 1)
    .toUpperCase()
  const hue = Array.from(name).reduce(
    (n, c) => (31 * n + c.charCodeAt(0)) % 360,
    0,
  )
  return { name, image, initial, hue }
}
export function guests(key: string | number) {
  return distinctPeople(credits[key]?.split(' ') ?? [])
}
export const historyNames = new Set([
  ...images.keys(),
  ...Object.keys(aliases),
  ...Object.values(credits).flatMap((x) => x.split(' ')),
])
// Match names in the Japanese original so all locales show the same badges.
// Suppress links and match complete usernames only.
const readable = [...historyNames]
  .filter(
    (n) =>
      n.length >= 3 &&
      !['Master', 'マスター', 'ばもし', 'はや', 'ゆき'].includes(n),
  )
  .sort((a, b) => b.length - a.length)
const pattern = new RegExp(
  '(?<![a-zA-Z0-9_])(?:' +
    readable.map((n) => n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|') +
    ')(?![a-zA-Z0-9_])',
  'gu',
)
export function mentions(row: string) {
  const body = row.replace(/<a\b[^>]*>.*?<\/a>/gs, '').replace(/<[^>]*>/g, '')
  const found = new Map<string, string>()
  for (const [name] of body.matchAll(pattern)) found.set(personKey(name), name)
  return [...found.values()]
}
