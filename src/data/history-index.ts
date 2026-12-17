import { mentions } from './history-crew'
export type HistoryRow = {
  html: string
  original: string
  people: string[]
  videos: string[]
  photos: string[]
  clips: { id: string; start: number; label: string }[]
  date: string
  prefix?: string
  tick?: string
}
const films = new Set(
  'odlH97QpxRQ TAVYXXB6_TU eTLAjE9yMdw GSPs0_nNrus bTA-8EgoPiA 3q-s5AvluUY LCMEB9DmaC8 03XvopRIHCc rMmc6GhfNfE oCuCHHE1wf8 6qTAqXaM9l8 eggz_aqDGmU U1YbIpRy9Xk Fy27JdYPero V_EH0cc5wvM HFN7eY1vd1s S0mcxOZsTsg jQzpb3h4dMA jW3rnFezgX4 v39e-uacOOU 9ni2F4Wlhx4 vNqeb3PJyAQ a4vgJnywy6o AyDoNaEpXKA NnNBoKdGoOQ JQMP62SQrA0 u0HOfz3xaUw YzC75SLrPwM NqAzJ4gpALI wBTnGGmUQG4 nylh_mzyxsw PaSuid2P5oY yxiBkBJzX50 QMjySvHdpWw VVY_CEImZRU YCqrWXvfca8 _P7Z9PGE-uc TPsbwbmuRa4'.split(
    ' ',
  ),
)
// Attach comparison maps to stable public source IDs, never translated text.
// The gallery labels later maps separately from evidence of the original event.
const comparisons: Record<string, string[]> = {
  '1086883057165930526': ['mapMain'],
  '1116503111893258250': ['mapResource'],
  '1165423758257967135': ['hub'],
  '1222850706449367121': ['oldRpg', 'mapRpg'],
  '1433837939388846203': ['season'],
  '1423294806360326204': ['mapLobby'],
  '1135574163080364103': ['oldResource'],
}
// Source posts identified in the published activity notes. Exclude requests,
// plans and reference material. Discord keeps control of attachment access.
const photoPosts = new Set([
  '787278536205139998', // 霧雨魔法店の開店と写真
  '802836379482456074', // 地下帝国のクレーンの写真
  '809950033659166741', // スケルトン像が建つ前の風景
  '812930328427495444', // 明かりに囲まれた地図
  '826829339278180392', // 城を下から見上げた写真
  '961162390244851732', // だりが共有した通りの画像
  '960708784345448448', // 4月5日の写真投稿
  '972305232702898257', // タケの写真2枚
  '960371240885948446', // だりのいろは祭りの写真
  '1004373559801557043', // 駅の外観写真
  '1004564718251430022', // 競技場と周辺の上空写真
  '1058763786590359603', // 枝豆が共有した写真2枚
  '1087658590686429224', // nnn_percentが共有した地図
  '1088049402444271686', // だりが共有した撮影会の画像
  '1124671167811305594', // 募集に添えられた画像
  '1190647991229497405', // 集まったプレイヤーの写真
  '1160333190330851339', // タケの建物の写真
  '1223588234823602278', // エンドポータル行きゲートの地図
  '1265749533435101367', // 地図に描いた2案
  '1399166418544623808', // ティムーが共有した線路の画像
  '1404373811650101268', // 地域を紹介した立体地図
  '1414913878097133629', // 線路と橋が写った地図
  '1414914292750487623', // 石造部分のゲーム内画像
  '1455935013915983873', // 前年の絵馬を紹介した写真
  '1487246486428324012', // 提案に添えた画像
  '1576623264833216563', // 作業画像7点の投稿
  '1579046790777405452', // エンドの建築途中の写真
  '787359196256796675', // 前線拠点の完成報告と写真
  '787839547546271755', // エンドポータルの写真
  '813637032152662016', // MODを使わないコンロの画像
  '817000725736980500', // トラップタワーの写真と設備の説明
  '818745128347893790', // 畳の完成写真
  '814547651818291240', // 造成地の画像
  '819704753310793759', // 新しいブレイズトラップの画像
  '841294480090464276', // 候補地の画像
  '843002247506821131', // 立ち読みカフェの案内と写真
  '844546715662155836', // Kuro nekoが共有した建物の画像
  '845647925355085824', // 新しい植林場の報告と入口の写真
  '860041983002804234', // 大きな木と周辺の画像
  '860045088901431306', // 日が低い時間帯の画像
  '860045026499100772', // 夜景の画像
  '981684994659483721', // 交易所の外観と内部
  '982172370791981096', // Yukkeが共有した写真集
  '981566467818553415', // taka8621が共有した建築写真
  '982178105919701012', // 永琳隊の写真
  '982177062355865660', // ウィザーと戦った別の写真5枚
  '1291056986695401537', // タケが寄せた街の写真
  '981565221913133116', // 夜の集合写真
  '982619031049744454', // 尖塔のある建物と飛行の写真
  '981851600735854612', // モニュメント横の集合写真
  '982174520121110560', // 遊園地周辺の地図と写真
  '982175911099125810', // 共有団地の写真
  '982616635158442045', // 埋め立て後の写真
  '982170908720496690', // 地上の地図
  '982183198253527120', // エンドとネザーの地図
  '981563638278156348', // 通りの風景が写った写真投稿
  '982617281676849212', // Dynmapの一部を写した画像
  '966244398117560340', // 店舗の写真と効果音の紹介
  '982547160568586280', // 地上の地図と被害範囲の報告
  '1002407115027128420', // 城門の制作途中の写真と屋根の相談
  '1052587034751021086', // ゆりが共有したゲーム内画像
  '1071406636536709140', // 豪雪地帯の新駅の写真と構内図
  '1089135055798022184', // 宿泊施設の完成写真
  '1135139794280775741', // 家の完成写真と協力への謝意
  '1098790759198629989', // 住宅地の整地計画と写真
  '1251076639966756987', // まみーの自動作業台と回路の写真
  '1265930414636142693', // 整地した区画の画像
  '1277670725318348904', // 展望台の案内と写真
  '1282725495556804740', // 水門の建設報告と写真
  '1473689219812823201', // 城の写真2枚
  '1483477083349979197', // 露天掘りの地図
  '1483477123594457210', // 地図で示した作業範囲
  '1519993483056648272', // ワールドマップの画像
  '871648212279242772', // haru3776が共有したスキン画像
  '929927801006588025', // YMが共有した案内本の画像
  '936503282040447047', // YMが共有した地図
  '982605304795648000', // 水中建築の画像
  '982605357115387924', // 枝豆の水中建築の画像
  '982617364954751026', // カモミール号の画像
  '1195367588977459271', // 背景を変えた画像
  '1278982136149311549', // Plutoの比較画像
  '1446002145030570015', // 案内に添えた広場の画像
])
const filmPosts = new Set([
  '981702068463104041', // 旧ワールドの映像
  '981706927174197298', // 骨馬の映像
  '981710489690210364', // トロッコの映像
  '981715153194192997', // 建物の周囲を写した映像
  '999883206729928726', // いろは祭りの記録動画
  '1142803183329103923', // Discordでの動画共有
  '1144615956870594642', // タケの庭が共有した2本の動画
  '1166454075852853309', // 駅改修の試作動画の共有
  '1243903712997412955', // マーケットから地下へ向かう映像
  '1329305777416179733', // タケの庭による元動画の共有
  '1356598851414523905', // ふぇるのによる動画の共有
  '1417487074180730980', // Timu Sulanuが共有したクイズ動画
  '1572274062959312911', // タケの庭が共有した制作動画
  '956139244097773568', // shoyuが共有した整地の動画
  '1023426519307145358', // タケが共有したエンドの映像
  '1102974933119815690', // Moonが共有した牢獄の解説動画
  '939372243635560458', // 公式の施設案内映像の共有
  '1221698340375367751', // 制作途中の映像
])

function markMediaLinks(html: string) {
  return html.replace(
    /<a href="https:\/\/discord\.com\/channels\/737538781024092170\/\d+\/(\d+)"/g,
    (link, id) => {
      const kind = photoPosts.has(id)
        ? 'photo'
        : filmPosts.has(id)
          ? 'film'
          : null
      return kind ? link + ' data-post-media="' + kind + '"' : link
    },
  )
}

// Blocks correspond to top-level Markdown elements, including headings.
// Keep the original order for continuations and lists. A source shared by
// several profiles is published once, with the first matching event.
const context: Record<string, number[]> = {
  betweenTowerNoneViolet: [20],
  springFestivalPvpFinalist: [103, 104, 105],
  raceAnnounce: [114],
  filmingMap: [154, 155, 156],
  summerEventDecidingMatch: [193, 194],
  harubiePveMap: [240],
  summerFireworksPreparation: [259, 261],
  lobbyBuildAndPhotography: [276],
  winterSnowballYMDa3: [325, 327],
  technicalLecture: [800],
  endExpeditionHelpLua: [375],
  festival: [293, 294, 589, 590, 591, 592, 593],
}

const topics = [2, 30, 69, 380, 607]
const undated = new Set([0, 1, 811])
// Place joint accounts at the first dated public report in the paragraph.
const datedReports: Record<number, string> = {
  36: '2022-02', // 938438678164934656
  37: '2022-09', // 1015876977795809351
  38: '2022-10', // A悠
  246: '2023-05',
}
const yearOverrides: Record<number, string> = {
  32: '2021',
  151: '2023',
  179: '2022',
  202: '2024',
  367: '2025',
}

export function historyIndex(japanese: string, translated: string) {
  const split = (html: string) =>
    html.trim().split(/(?=<(?:h[23]|p|ul)(?:\s|>))/u)
  const original = split(japanese)
  const blocks = split(translated)
  if (
    original.length !== 812 ||
    blocks.length !== original.length ||
    topics.some((i) => !blocks[i].startsWith('<h2'))
  )
    throw new Error('Review contributor history block mapping')
  const links = (row: string) =>
    Array.from(row.matchAll(/href="(https?:[^"]+)"/g), (m) =>
      m[1].replaceAll('&amp;', '&'),
    )
  const bySource = new Map<string, number>()
  const byYear = new Map<string, Map<number, number[]>>()
  const dates: string[] = []
  let month = ''
  let year = ''
  let topic = 2
  for (const [i, row] of original.entries()) {
    if (topics.includes(i)) {
      topic = i
      month = ''
      year = ''
      continue
    }
    if (row.startsWith('<h3')) continue
    const previous = year
    year = yearOverrides[i] ?? row.match(/^<p[^>]*>(20\d\d)年/)?.[1] ?? year
    if (previous !== year) month = ''
    const m = row.match(/^<p[^>]*>(?:20\d\d年)?(1[0-2]|[1-9])月/)
    if (m) month = '-' + m[1].padStart(2, '0')
    dates[i] = datedReports[i] ?? year + (month || '-12')
    const key = undated.has(i) ? '' : dates[i].slice(0, 4)
    if (!key && !undated.has(i))
      throw new Error('Missing year for history block ' + i)
    if (!byYear.has(key)) byYear.set(key, new Map())
    const group = byYear.get(key)!
    if (!group.has(topic)) group.set(topic, [])
    group.get(topic)!.push(i)
    const sources = links(row)
    if (sources.join('\n') !== links(blocks[i]).join('\n'))
      throw new Error('History source mismatch in block ' + i)
    for (const url of sources) bySource.set(url, i)
  }
  const shown = new Set<string>()
  const used = new Set<number>()
  const claim = (ids: number[]) =>
    ids
      .filter((i) => {
        if (used.has(i)) return false
        used.add(i)
        return true
      })
      .map((i): HistoryRow => {
        const videos: string[] = []
        const photos = links(original[i]).flatMap(
          (url) => comparisons[url.split('/').at(-1)!] ?? [],
        )
        const clips: HistoryRow['clips'] = []
        for (const [, id, time, title] of blocks[i].matchAll(
          /<a\b[^>]*href="https:\/\/www\.youtube\.com\/watch\?v=([\w-]{11})&(?:amp;)?t=(\d+)s?"[^>]*>(.*?)<\/a>/gs,
        )) {
          if (!films.has(id)) continue
          const label = title.replace(/<[^>]*>/g, '').replaceAll('&amp;', '&')
          clips.push({ id, start: Number(time), label })
        }
        for (const url of links(original[i])) {
          const id = url.match(
            /^https:\/\/www\.youtube\.com\/(?:watch\?v=|live\/|shorts\/)([\w-]{11})/,
          )?.[1]
          if (id && films.has(id) && !shown.has(id)) {
            videos.push(id)
            shown.add(id)
          }
        }
        // Only standalone dates belong on the rail. An inferred month is
        // useful for sorting, but must not turn into a displayed date.
        const prefix = original[i].match(
          /^<p[^>]*>((?:(20\d\d)年)?(\d{1,2})月(?:(\d{1,2})日)?、)/,
        )
        const month =
          prefix &&
          (prefix[2] ?? dates[i].slice(0, 4)) + '-' + prefix[3].padStart(2, '0')
        const tick =
          month === dates[i]
            ? month + (prefix?.[4] ? '-' + prefix[4].padStart(2, '0') : '')
            : undefined
        return {
          prefix: tick ? prefix?.[1] : undefined,
          tick,
          html: markMediaLinks(blocks[i]),
          original: original[i],
          people: mentions(original[i]),
          date: dates[i],
          videos,
          photos,
          clips,
        }
      })
  return {
    memory(block: number) {
      const [row] = claim([block])
      if (!row || !row.html.startsWith('<p'))
        throw new Error('Invalid memory block ' + block)
      return row.html
    },
    event(id: string, sources: string[]) {
      const ids = [...(context[id] ?? [])]
      for (const source of sources) {
        const i = bySource.get(source)
        if (i !== undefined) ids.push(i)
      }
      return claim(ids.sort((a, b) => a - b))
    },
    remaining(year: string) {
      return [...(byYear.get(year) ?? [])]
        .map(([heading, ids]) => ({
          title:
            heading === 2 ? '' : blocks[heading].replace(/<[^>]+>/g, '').trim(),
          rows: claim(ids),
        }))
        .filter((group) => group.rows.length)
    },
    check() {
      if (shown.size !== films.size)
        throw new Error('Missing recording in history gallery')
      if (used.size !== 804)
        throw new Error(
          'Missing contributor history records: ' + (804 - used.size),
        )
    },
  }
}
