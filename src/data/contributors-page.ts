import type { Locale } from '../i18n/config'

export const contributorsPath = '/contributors/'
export const activityArchivePath = '/stories/aceserver-contributors/'

export const contributorsPageCopy: Record<
  Locale,
  { title: string; lead: string }
> = {
  ja: {
    title: '協力者とロードマップ',
    lead: 'エースサーバーを支えてきた人たちと、今後の予定や提案を紹介します。',
  },
  en: {
    title: 'Contributors and roadmap',
    lead: 'Meet the people who have shaped Aceserver and explore upcoming plans and proposals.',
  },
  'zh-cn': {
    title: '协作者与路线图',
    lead: '认识一路支持 Aceserver 的玩家，了解接下来的计划与提案。',
  },
  es: {
    title: 'Colaboradores y hoja de ruta',
    lead: 'Conoce a quienes han contribuido a Aceserver y consulta los próximos planes y propuestas.',
  },
  pt: {
    title: 'Colaboradores e roteiro',
    lead: 'Conheça quem ajudou a construir o Aceserver e confira os próximos planos e propostas.',
  },
  fr: {
    title: 'Contributeurs et feuille de route',
    lead: 'Découvrez les personnes qui ont fait grandir Aceserver, ainsi que les projets et propositions à venir.',
  },
  ko: {
    title: '기여자와 로드맵',
    lead: '에이스서버를 함께 만들어 온 사람들과 앞으로의 계획과 제안을 확인하세요.',
  },
  de: {
    title: 'Mitwirkende und Ausblick',
    lead: 'Lerne die Menschen kennen, die Aceserver geprägt haben, und entdecke kommende Pläne und Vorschläge.',
  },
  ru: {
    title: 'Участники и планы',
    lead: 'Познакомьтесь с людьми, которые помогали развивать Aceserver, и узнайте о будущих планах и предложениях.',
  },
}
