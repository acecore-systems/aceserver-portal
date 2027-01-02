import type { Locale } from '../i18n/config'
const copy = {
  ja: {
    title: 'スキンメーカー',
    intro:
      'イメージを、あなたのスキンに。画像や言葉から作って、ぐるっと確かめよう。',
    model: '腕のタイプ',
    reference: '参考画像（任意・PNG / JPEG / WebP、5 MBまで）',
    prompt: 'どんなスキンにしますか？',
    generate: '生成する',
    generating: 'スキンを生成中',
    elapsed: '経過時間',
    waiting: '生成結果を待っています。このページを開いたままお待ちください。',
    download: '64×64 PNGを保存',
    clear: '最初から',
    draftSaved:
      'この作品はこのブラウザーに自動保存されます。「最初から」で消せます。',
    draftRestored: '前回の作品を復元しました。「最初から」で消せます。',
    draftFailed: '自動保存できません。PNGを保存してください。',
    preview: '仕上がりを確認',
    empty: '生成すると、ここに実際の出力が表示されます。',
    busy: '制作中です。1〜4分ほどかかることがあります。',
    ready: '準備できました。',
    disabled: 'AI生成は現在準備中です。',
    requestId: '問い合わせ用ID',
    error:
      '生成できませんでした。前のスキンは保持しています。繰り返し失敗する場合は、問い合わせ用IDをお知らせください。',
    refunded: '今回の失敗は1日の利用回数に含めません。',
    invalid: 'PNG・JPEG・WebP形式で5 MB以下の参考画像を選んでください。',
    consent:
      '画像を使う権利があり、文章・画像を現在選択されているMetaまたはCloudflare Workers AIのモデルへ送ることに同意します。',
    privacy:
      '送信前に参考画像を最大256×256へ縮小し、メタデータを除去します。文章・参考画像はこのサイトに保存しません。ストアへの公開に同意した場合だけ、スキンと名前を保存し、誰でもダウンロードできるようにします。未公開の作品は最新の1件をこのブラウザー内に最長30日自動保存し、自動保存のためにサーバーへ送ることはありません。「最初から」で消せます。共用の端末では使用後に消してください。AI処理には設定中のMeta APIまたはCloudflare Workers AIを使い、各提供元のデータ保持条件が適用されます。個人情報や秘密を含む画像は使わないでください。',
    note: 'Classicは4px、Slimは3pxの腕です。ドラッグで回転できます。ゲーム側でも同じ型を選び、カスタムスキンの読み込み機能を使ってください。',
    remove: '参考画像を外す',
    webgl:
      '3Dを表示できません。WebGL対応ブラウザをご利用ください。下のPNGは保存できます。',
    rotate: '自動回転',
    limit:
      '利用上限に達しました（1分に1回・1日5回、全体で1日100回）。時間をおいてお試しください。',
    verify: '確認チェックを完了してください。',
    exampleNote:
      '作例：開発時の検証でAIが実際に作ったスキンです。結果は毎回変わります。',
    promptExamplesTitle: '入力例から選ぶ',
    promptExampleLabels: [
      '探検家',
      '星読み',
      'アマガエル配達員',
      'キツネのパン職人',
    ],
    promptExamples: [
      '栗色の短髪、青い目、深緑の探検家ジャケット、金色のスカーフ、紺のズボン、茶色のブーツ。背中に革の小さなリュック。袖口と襟にも立体レイヤーを使う。',
      '銀色の長い髪と紫の目の星読み。濃紺のローブに金色の星の刺しゅう、白い手袋、腰に小さな真鍮の望遠鏡。フードとローブの裾は立体レイヤーにする。',
      'アマガエルをモチーフにした配達員。丸い目がついた黄緑色のフード、黄色い雨合羽、水色のシャツ、赤い肩掛けかばん、紺の長靴。フードの目と雨合羽の裾は立体レイヤーで表現する。',
      'オレンジ色の毛のキツネのパン職人。白い口元と先が黒い耳、生成りのコックコート、えんじ色のエプロン、胸ポケットに小さな麦の穂、茶色の靴。耳とエプロンは立体レイヤーで少し浮かせる。',
    ],
    faceNames: ['上', '下', '右側', '正面', '左側', '背面'],
    layerNames: ['基本', '外側'],
  },
  en: {
    title: 'Skin Maker',
    intro:
      'Turn an idea into your skin. Create from a picture or words, then see every side.',
    model: 'Arm type',
    reference: 'Reference (optional · PNG / JPEG / WebP, up to 5 MB)',
    prompt: 'Describe your skin',
    generate: 'Generate',
    generating: 'Generating your skin',
    elapsed: 'Elapsed time',
    waiting: 'Waiting for the generated skin. Please keep this page open.',
    download: 'Save 64×64 PNG',
    clear: 'Start over',
    draftSaved:
      'This skin is autosaved in this browser. "Start over" deletes it.',
    draftRestored:
      'Your previous skin has been restored. "Start over" deletes it.',
    draftFailed: 'Autosave is unavailable. Please save the PNG.',
    preview: 'Inspect your skin',
    empty: 'Generate a skin to see the actual output here.',
    busy: 'Creating. This may take 1–4 minutes.',
    ready: 'Ready.',
    disabled: 'AI generation is currently unavailable.',
    requestId: 'Support ID',
    error:
      'Generation failed. Your previous skin is safe. If this keeps happening, share the support ID.',
    refunded: "This failed attempt doesn't count toward your daily limit.",
    invalid: 'Choose a PNG, JPEG or WebP reference up to 5 MB.',
    consent:
      'I have rights to use these images and agree to send the text and images to the currently selected Meta or Cloudflare Workers AI model.',
    privacy:
      'References are resized to 256×256 maximum and stripped of metadata before sending. This site does not store prompts or reference images. Only when you agree to publish to the store are the skin and its name saved for anyone to download. Your latest unpublished skin is autosaved in this browser for up to 30 days and is not sent to a server for autosave. "Start over" deletes it. On a shared device, delete it when you finish. Processing uses the configured Meta API or Cloudflare Workers AI, subject to that provider’s data retention terms. Do not upload private or sensitive information.',
    note: 'Classic has 4px arms; Slim has 3px arms. Drag to rotate. Select the same type when importing the skin in your game.',
    remove: 'Remove reference',
    webgl:
      '3D unavailable. Use a WebGL browser. You can still save the PNG below.',
    rotate: 'Auto rotate',
    limit:
      'Limit reached (1/minute, 5/day per visitor; 100/day total). Please try later.',
    verify: 'Complete the verification check.',
    exampleNote:
      'Example: a skin the AI actually made during development testing. Results differ every time.',
    promptExamplesTitle: 'Start from an example',
    promptExampleLabels: [
      'Explorer',
      'Stargazer',
      'Tree frog courier',
      'Fox baker',
    ],
    promptExamples: [
      'Short chestnut hair, blue eyes, a deep green explorer jacket, a golden scarf, navy trousers and brown boots. A small leather backpack on the back. Use raised outer layers on the cuffs and collar too.',
      'A stargazer with long silver hair and purple eyes. A midnight blue robe embroidered with golden stars, white gloves and a small brass telescope at the hip. Make the hood and robe hem raised outer layers.',
      'A courier inspired by a tree frog. A lime green hood with round eyes, a yellow raincoat, a light blue shirt, a red shoulder bag and navy rain boots. Show the eyes on the hood and the raincoat hem with raised outer layers.',
      'A fox baker with orange fur. A white muzzle, black-tipped ears, a cream chef jacket, a wine red apron, a small ear of wheat in the chest pocket and brown shoes. Raise the ears and apron slightly with outer layers.',
    ],
    faceNames: ['Top', 'Bottom', 'Right', 'Front', 'Left', 'Back'],
    layerNames: ['Base', 'Outer'],
  },
  'zh-cn': {
    title: '皮肤制作器',
    intro: '把创意变成你的皮肤。从图片或文字开始，查看每个角度。',
    model: '手臂类型',
    reference: '参考图片（可选 · PNG / JPEG / WebP，最大5 MB）',
    prompt: '描述想要的皮肤',
    generate: '生成',
    generating: '正在生成皮肤',
    elapsed: '已用时间',
    waiting: '正在等待生成结果。请保持此页面打开。',
    download: '保存64×64 PNG',
    clear: '重新开始',
    draftSaved: '此作品会自动保存在本浏览器中。可用“重新开始”删除。',
    draftRestored: '已恢复上次的作品。可用“重新开始”删除。',
    draftFailed: '无法自动保存。请保存PNG。',
    preview: '查看成品',
    empty: '生成后，这里会显示实际输出。',
    busy: '正在制作，可能需要1–4分钟。',
    ready: '已就绪。',
    disabled: 'AI生成功能暂不可用。',
    requestId: '支持 ID',
    error: '生成失败。之前的皮肤已保留。如果问题持续出现，请提供支持 ID。',
    refunded: '本次失败不计入每日使用次数。',
    invalid: '请选择不超过5 MB的PNG、JPEG或WebP参考图片。',
    consent:
      '我有权使用这些图片，并同意将文字和图片发送给当前选用的Meta或Cloudflare Workers AI模型。',
    privacy:
      '发送前，参考图片会缩小至最大256×256并移除元数据。本站不保存描述或参考图片。仅在您同意发布到商店时保存皮肤和名称，供任何人下载。最新的一件未公开作品会在此浏览器中自动保存最多30天，不会为自动保存而发送到服务器。可用“重新开始”删除。在公用设备上，用完后请删除。处理使用当前配置的Meta API或Cloudflare Workers AI，并适用相应服务商的数据保留条款。请勿上传隐私或敏感信息。',
    note: 'Classic手臂宽4像素，Slim宽3像素。拖动可旋转。在游戏中导入皮肤时请选择相同类型。',
    remove: '移除参考图片',
    webgl: '无法显示3D。请使用支持WebGL的浏览器。仍可保存下方PNG。',
    rotate: '自动旋转',
    limit: '已达上限（每分钟1次、每人每天5次、全站每天100次）。请稍后再试。',
    verify: '请完成验证。',
    exampleNote: '示例：这是开发测试时AI实际生成的皮肤。每次生成的结果都不同。',
    promptExamplesTitle: '从示例中选择',
    promptExampleLabels: ['探险家', '观星者', '树蛙快递员', '狐狸面包师'],
    promptExamples: [
      '栗色短发、蓝色眼睛、深绿色探险家夹克、金色围巾、藏青色长裤、棕色靴子。背上有一个小皮背包。袖口和领子也使用立体外层。',
      '银色长发、紫色眼睛的观星者。绣有金色星星的深蓝色长袍、白手套，腰间挂着一支黄铜小望远镜。兜帽和长袍下摆做成立体外层。',
      '以树蛙为主题的快递员。带圆眼睛的黄绿色兜帽、黄色雨衣、浅蓝色衬衫、红色斜挎包、藏青色雨靴。兜帽上的眼睛和雨衣下摆用立体外层表现。',
      '橙色毛发的狐狸面包师。白色的嘴部、黑色耳尖、米白色厨师服、酒红色围裙、胸前口袋里插着一小束麦穗、棕色鞋子。耳朵和围裙用立体外层稍微凸起。',
    ],
    faceNames: ['顶部', '底部', '右侧', '正面', '左侧', '背面'],
    layerNames: ['基础', '外层'],
  },
  es: {
    title: 'Creador de skins',
    intro:
      'Convierte una idea en tu skin. Crea desde una imagen o palabras y mira todos los lados.',
    model: 'Tipo de brazos',
    reference: 'Referencia (opcional · PNG / JPEG / WebP, hasta 5 MB)',
    prompt: 'Describe tu skin',
    generate: 'Generar',
    generating: 'Generando tu skin',
    elapsed: 'Tiempo transcurrido',
    waiting: 'Esperando el resultado. Mantén esta página abierta.',
    download: 'Guardar PNG de 64×64',
    clear: 'Empezar de nuevo',
    draftSaved:
      'Esta skin se guarda automáticamente en este navegador. «Empezar de nuevo» la borra.',
    draftRestored:
      'Se ha recuperado tu skin anterior. «Empezar de nuevo» la borra.',
    draftFailed: 'No se puede guardar automáticamente. Guarda el PNG.',
    preview: 'Revisar tu skin',
    empty: 'Genera una skin para ver el resultado aquí.',
    busy: 'Creando. Puede tardar 1–4 minutos.',
    ready: 'Todo listo.',
    disabled: 'La generación con IA no está disponible.',
    requestId: 'ID de soporte',
    error:
      'No se pudo generar. Tu skin anterior se conserva. Si el problema persiste, indica el ID de soporte.',
    refunded: 'Este intento fallido no cuenta para tu límite diario.',
    invalid: 'Elige una referencia PNG, JPEG o WebP de hasta 5 MB.',
    consent:
      'Tengo derecho a usar estas imágenes y acepto enviar el texto y las imágenes al modelo seleccionado de Meta o Cloudflare Workers AI.',
    privacy:
      'Las referencias se reducen a un máximo de 256×256 y se eliminan sus metadatos antes del envío. Este sitio no guarda descripciones ni referencias. Solo si aceptas publicar en la tienda se guardan la skin y su nombre para que cualquiera las descargue. Tu última skin sin publicar se guarda automáticamente en este navegador hasta 30 días y no se envía a ningún servidor para guardarla. «Empezar de nuevo» la borra. En un equipo compartido, bórrala al terminar. El procesamiento usa la API de Meta o Cloudflare Workers AI según la configuración y se aplican las condiciones de retención de ese proveedor. No subas información privada o sensible.',
    note: 'Classic tiene brazos de 4px; Slim, de 3px. Arrastra para girar. Selecciona el mismo tipo al importar la skin en el juego.',
    remove: 'Quitar referencia',
    webgl:
      '3D no disponible. Usa un navegador con WebGL. Puedes guardar el PNG de abajo.',
    rotate: 'Giro automático',
    limit:
      'Límite alcanzado (1/minuto, 5/día por visitante; 100/día en total). Inténtalo más tarde.',
    verify: 'Completa la verificación.',
    exampleNote:
      'Ejemplo: una skin que la IA creó realmente en las pruebas de desarrollo. El resultado cambia cada vez.',
    promptExamplesTitle: 'Elige un ejemplo',
    promptExampleLabels: [
      'Explorador',
      'Astrónoma',
      'Rana mensajera',
      'Zorro panadero',
    ],
    promptExamples: [
      'Pelo corto castaño, ojos azules, chaqueta de explorador verde oscuro, bufanda dorada, pantalones azul marino y botas marrones. Una pequeña mochila de cuero a la espalda. Usa capas exteriores en relieve también en los puños y el cuello.',
      'Una astrónoma de pelo largo plateado y ojos morados. Túnica azul noche bordada con estrellas doradas, guantes blancos y un pequeño telescopio de latón en la cintura. La capucha y el bajo de la túnica van en capa exterior en relieve.',
      'Un mensajero inspirado en una ranita verde. Capucha verde lima con ojos redondos, chubasquero amarillo, camisa celeste, bandolera roja y botas de agua azul marino. Los ojos de la capucha y el bajo del chubasquero van en capa exterior en relieve.',
      'Un zorro panadero de pelaje naranja. Hocico blanco, orejas con la punta negra, chaqueta de cocinero color crudo, delantal granate, una pequeña espiga de trigo en el bolsillo del pecho y zapatos marrones. Las orejas y el delantal sobresalen un poco con la capa exterior.',
    ],
    faceNames: ['Arriba', 'Abajo', 'Derecha', 'Frente', 'Izquierda', 'Espalda'],
    layerNames: ['Base', 'Exterior'],
  },
  pt: {
    title: 'Criador de skins',
    intro:
      'Transforme uma ideia na sua skin. Crie com imagens ou palavras e confira todos os lados.',
    model: 'Tipo de braços',
    reference: 'Referência (opcional · PNG / JPEG / WebP, até 5 MB)',
    prompt: 'Descreva sua skin',
    generate: 'Gerar',
    generating: 'Gerando sua skin',
    elapsed: 'Tempo decorrido',
    waiting: 'Aguardando o resultado. Mantenha esta página aberta.',
    download: 'Salvar PNG de 64×64',
    clear: 'Recomeçar',
    draftSaved:
      'Esta skin é salva automaticamente neste navegador. “Recomeçar” a apaga.',
    draftRestored: 'Sua skin anterior foi restaurada. “Recomeçar” a apaga.',
    draftFailed: 'Não é possível salvar automaticamente. Salve o PNG.',
    preview: 'Confira sua skin',
    empty: 'Gere uma skin para ver o resultado aqui.',
    busy: 'Criando. Pode levar 1–4 minutos.',
    ready: 'Tudo pronto.',
    disabled: 'A geração por IA está indisponível.',
    requestId: 'ID de suporte',
    error:
      'Não foi possível gerar. Sua skin anterior foi mantida. Se o problema persistir, informe o ID de suporte.',
    refunded: 'Esta tentativa com falha não conta no seu limite diário.',
    invalid: 'Escolha uma referência PNG, JPEG ou WebP de até 5 MB.',
    consent:
      'Tenho direito de usar estas imagens e concordo em enviar o texto e as imagens ao modelo selecionado da Meta ou da Cloudflare Workers AI.',
    privacy:
      'Referências são reduzidas a no máximo 256×256 e têm os metadados removidos antes do envio. Este site não armazena descrições ou referências. Somente com seu consentimento para publicar na loja, a skin e seu nome são salvos para qualquer pessoa baixar. Sua última skin não publicada é salva automaticamente neste navegador por até 30 dias e não é enviada a um servidor para isso. “Recomeçar” a apaga. Em um aparelho compartilhado, apague-a ao terminar. O processamento usa a API da Meta ou o Cloudflare Workers AI conforme a configuração, sujeito às condições de retenção do provedor. Não envie informações privadas ou sensíveis.',
    note: 'Classic tem braços de 4px; Slim, de 3px. Arraste para girar. Selecione o mesmo tipo ao importar a skin no jogo.',
    remove: 'Remover referência',
    webgl:
      '3D indisponível. Use um navegador com WebGL. Você ainda pode salvar o PNG abaixo.',
    rotate: 'Giro automático',
    limit:
      'Limite atingido (1/minuto, 5/dia por visitante; 100/dia no total). Tente mais tarde.',
    verify: 'Conclua a verificação.',
    exampleNote:
      'Exemplo: uma skin que a IA realmente criou nos testes de desenvolvimento. O resultado muda a cada vez.',
    promptExamplesTitle: 'Escolha um exemplo',
    promptExampleLabels: [
      'Explorador',
      'Astrônoma',
      'Rã entregadora',
      'Raposa padeira',
    ],
    promptExamples: [
      'Cabelo curto castanho, olhos azuis, jaqueta de explorador verde-escura, cachecol dourado, calça azul-marinho e botas marrons. Uma pequena mochila de couro nas costas. Use camadas externas em relevo também nos punhos e na gola.',
      'Uma astrônoma de longos cabelos prateados e olhos roxos. Manto azul-noite bordado com estrelas douradas, luvas brancas e um pequeno telescópio de latão na cintura. O capuz e a barra do manto ficam na camada externa em relevo.',
      'Um entregador inspirado em uma perereca. Capuz verde-limão com olhos redondos, capa de chuva amarela, camisa azul-clara, bolsa transversal vermelha e galochas azul-marinho. Os olhos do capuz e a barra da capa ficam na camada externa em relevo.',
      'Uma raposa padeira de pelo laranja. Focinho branco, orelhas com pontas pretas, dólmã cor creme, avental vinho, um pequeno ramo de trigo no bolso do peito e sapatos marrons. As orelhas e o avental ficam um pouco salientes com a camada externa.',
    ],
    faceNames: ['Topo', 'Baixo', 'Direita', 'Frente', 'Esquerda', 'Costas'],
    layerNames: ['Base', 'Externa'],
  },
  fr: {
    title: 'Créateur de skins',
    intro:
      'Transformez une idée en skin. Partez d’une image ou de mots et découvrez chaque côté.',
    model: 'Type de bras',
    reference: 'Référence (facultative · PNG / JPEG / WebP, 5 Mo maximum)',
    prompt: 'Décrivez votre skin',
    generate: 'Générer',
    generating: 'Création de votre skin',
    elapsed: 'Temps écoulé',
    waiting: 'En attente du résultat. Gardez cette page ouverte.',
    download: 'Enregistrer le PNG 64×64',
    clear: 'Recommencer',
    draftSaved:
      'Ce skin est enregistré automatiquement dans ce navigateur. « Recommencer » l’efface.',
    draftRestored:
      'Votre skin précédent a été restauré. « Recommencer » l’efface.',
    draftFailed: 'Enregistrement automatique impossible. Enregistrez le PNG.',
    preview: 'Inspecter votre skin',
    empty: 'Générez un skin pour voir le résultat ici.',
    busy: 'Création en cours. Cela peut prendre 1 à 4 minutes.',
    ready: 'Prêt.',
    disabled: 'La génération IA est indisponible.',
    requestId: 'ID de suivi',
    error:
      'La génération a échoué. Votre skin précédent est conservé. Si le problème persiste, communiquez l’ID de suivi.',
    refunded: 'Cet échec n’est pas décompté de votre limite quotidienne.',
    invalid: 'Choisissez une référence PNG, JPEG ou WebP de 5 Mo maximum.',
    consent:
      'Je dispose des droits sur ces images et j’accepte d’envoyer le texte et les images au modèle choisi de Meta ou de Cloudflare Workers AI.',
    privacy:
      'Les références sont réduites à 256×256 maximum et leurs métadonnées supprimées avant envoi. Ce site ne conserve ni descriptions ni images de référence. Le skin et son nom sont enregistrés pour tous uniquement si vous consentez à les publier dans la boutique. Votre dernier skin non publié est enregistré automatiquement dans ce navigateur pendant 30 jours au maximum, sans être envoyé à un serveur pour cela. « Recommencer » l’efface. Sur un appareil partagé, effacez-le après usage. Le traitement utilise l’API Meta ou Cloudflare Workers AI selon la configuration, sous réserve des conditions de conservation du fournisseur. N’envoyez pas d’informations privées ou sensibles.',
    note: 'Classic a des bras de 4px ; Slim de 3px. Faites glisser pour tourner. Choisissez le même type lors de l’importation dans le jeu.',
    remove: 'Retirer la référence',
    webgl:
      '3D indisponible. Utilisez un navigateur WebGL. Le PNG ci-dessous reste enregistrable.',
    rotate: 'Rotation automatique',
    limit:
      'Limite atteinte (1/minute, 5/jour par visiteur ; 100/jour au total). Réessayez plus tard.',
    verify: 'Terminez la vérification.',
    exampleNote:
      'Exemple : un skin réellement créé par l’IA pendant les tests de développement. Le résultat change à chaque fois.',
    promptExamplesTitle: 'Partir d’un exemple',
    promptExampleLabels: [
      'Exploratrice',
      'Astronome',
      'Rainette coursière',
      'Renard boulanger',
    ],
    promptExamples: [
      'Cheveux courts châtains, yeux bleus, veste d’exploration vert foncé, écharpe dorée, pantalon bleu marine et bottes marron. Un petit sac à dos en cuir. Utiliser aussi la couche extérieure en relief pour les poignets et le col.',
      'Une astronome aux longs cheveux argentés et aux yeux violets. Robe bleu nuit brodée d’étoiles dorées, gants blancs et petite longue-vue en laiton à la ceinture. La capuche et le bas de la robe sont en couche extérieure en relief.',
      'Un coursier inspiré d’une rainette. Capuche vert pomme avec des yeux ronds, ciré jaune, chemise bleu clair, sacoche rouge en bandoulière et bottes de pluie bleu marine. Les yeux de la capuche et le bas du ciré sont en couche extérieure en relief.',
      'Un renard boulanger au pelage orange. Museau blanc, oreilles à pointes noires, veste de chef écrue, tablier bordeaux, un petit épi de blé dans la poche de poitrine et chaussures marron. Les oreilles et le tablier ressortent un peu grâce à la couche extérieure.',
    ],
    faceNames: ['Dessus', 'Dessous', 'Droite', 'Avant', 'Gauche', 'Dos'],
    layerNames: ['Base', 'Extérieure'],
  },
  ko: {
    title: '스킨 메이커',
    intro:
      '아이디어를 나만의 스킨으로. 이미지나 글로 만들고 모든 각도에서 확인하세요.',
    model: '팔 유형',
    reference: '참고 이미지 (선택 · PNG / JPEG / WebP, 최대 5 MB)',
    prompt: '원하는 스킨을 설명하세요',
    generate: '생성',
    generating: '스킨 생성 중',
    elapsed: '경과 시간',
    waiting: '생성 결과를 기다리고 있습니다. 이 페이지를 열어 두세요.',
    download: '64×64 PNG 저장',
    clear: '처음부터',
    draftSaved:
      '이 작품은 이 브라우저에 자동 저장됩니다. "처음부터"로 삭제할 수 있습니다.',
    draftRestored: '이전 작품을 복원했습니다. "처음부터"로 삭제할 수 있습니다.',
    draftFailed: '자동 저장할 수 없습니다. PNG를 저장하세요.',
    preview: '완성된 스킨 확인',
    empty: '생성하면 실제 결과가 여기에 표시됩니다.',
    busy: '제작 중입니다. 1~4분 정도 걸릴 수 있습니다.',
    ready: '준비되었습니다.',
    disabled: '현재 AI 생성을 사용할 수 없습니다.',
    requestId: '문의 ID',
    error:
      '생성하지 못했습니다. 이전 스킨은 유지됩니다. 계속 실패하면 문의 ID를 알려 주세요.',
    refunded: '이번 실패는 하루 이용 횟수에 포함되지 않습니다.',
    invalid: '5 MB 이하의 PNG, JPEG 또는 WebP 참고 이미지를 선택하세요.',
    consent:
      '이 이미지를 사용할 권리가 있으며 글과 이미지를 현재 선택된 Meta 또는 Cloudflare Workers AI 모델로 보내는 데 동의합니다.',
    privacy:
      '참고 이미지는 전송 전에 최대 256×256으로 축소하고 메타데이터를 제거합니다. 이 사이트는 설명이나 참고 이미지를 저장하지 않습니다. 스토어 공개에 동의한 경우에만 스킨과 이름을 저장하여 누구나 다운로드할 수 있게 합니다. 공개하지 않은 최신 작품 1개는 이 브라우저에 최대 30일 동안 자동 저장되며, 자동 저장을 위해 서버로 보내지 않습니다. "처음부터"로 삭제할 수 있습니다. 공용 기기에서는 사용 후 삭제하세요. 설정에 따라 Meta API 또는 Cloudflare Workers AI로 처리하며 해당 제공업체의 데이터 보관 조건이 적용됩니다. 개인정보나 민감한 정보는 올리지 마세요.',
    note: 'Classic은 4px, Slim은 3px 팔입니다. 드래그하여 회전하세요. 게임에서 스킨을 불러올 때 같은 유형을 선택하세요.',
    remove: '참고 이미지 제거',
    webgl:
      '3D를 표시할 수 없습니다. WebGL 브라우저를 사용하세요. 아래 PNG는 저장할 수 있습니다.',
    rotate: '자동 회전',
    limit:
      '한도에 도달했습니다 (분당 1회, 개인별 하루 5회, 전체 하루 100회). 나중에 시도하세요.',
    verify: '인증을 완료하세요.',
    exampleNote:
      '예시: 개발 중 검증에서 AI가 실제로 만든 스킨입니다. 결과는 매번 달라집니다.',
    promptExamplesTitle: '예시 문장에서 고르기',
    promptExampleLabels: [
      '탐험가',
      '별 관측가',
      '청개구리 배달원',
      '여우 제빵사',
    ],
    promptExamples: [
      '밤색 짧은 머리, 파란 눈, 짙은 녹색 탐험가 재킷, 금색 스카프, 남색 바지, 갈색 부츠. 등에는 작은 가죽 배낭. 소매 끝과 옷깃에도 입체 외부 레이어를 사용해 주세요.',
      '은빛 긴 머리와 보라색 눈의 별 관측가. 금색 별을 수놓은 짙은 남색 로브, 흰 장갑, 허리에는 작은 황동 망원경. 후드와 로브 밑단은 입체 외부 레이어로 만들어 주세요.',
      '청개구리를 모티브로 한 배달원. 동그란 눈이 달린 연두색 후드, 노란 비옷, 하늘색 셔츠, 빨간 크로스백, 남색 장화. 후드의 눈과 비옷 밑단은 입체 외부 레이어로 표현해 주세요.',
      '주황색 털의 여우 제빵사. 하얀 주둥이와 끝이 검은 귀, 미색 조리복, 자주색 앞치마, 가슴 주머니의 작은 밀 이삭, 갈색 신발. 귀와 앞치마는 외부 레이어로 살짝 도드라지게 해 주세요.',
    ],
    faceNames: ['위', '아래', '오른쪽', '정면', '왼쪽', '뒷면'],
    layerNames: ['기본', '외부'],
  },
  de: {
    title: 'Skin-Maker',
    intro:
      'Mach aus einer Idee deinen Skin. Erstelle ihn aus Bildern oder Worten und prüfe jede Seite.',
    model: 'Armtyp',
    reference: 'Vorlage (optional · PNG / JPEG / WebP, bis 5 MB)',
    prompt: 'Beschreibe deinen Skin',
    generate: 'Generieren',
    generating: 'Dein Skin wird erstellt',
    elapsed: 'Verstrichene Zeit',
    waiting: 'Warten auf das Ergebnis. Lass diese Seite geöffnet.',
    download: '64×64 PNG speichern',
    clear: 'Neu beginnen',
    draftSaved:
      'Dieser Skin wird automatisch in diesem Browser gespeichert. „Neu beginnen“ löscht ihn.',
    draftRestored:
      'Dein letzter Skin wurde wiederhergestellt. „Neu beginnen“ löscht ihn.',
    draftFailed:
      'Automatisches Speichern nicht möglich. Bitte speichere die PNG.',
    preview: 'Skin prüfen',
    empty: 'Erstelle einen Skin, um das Ergebnis hier zu sehen.',
    busy: 'Wird erstellt. Das kann 1–4 Minuten dauern.',
    ready: 'Bereit.',
    disabled: 'KI-Generierung ist derzeit nicht verfügbar.',
    requestId: 'Support-ID',
    error:
      'Generierung fehlgeschlagen. Dein vorheriger Skin bleibt erhalten. Teile bei wiederholten Fehlern die Support-ID mit.',
    refunded: 'Dieser Fehlversuch zählt nicht zu deinem Tageslimit.',
    invalid: 'Wähle ein PNG-, JPEG- oder WebP-Referenzbild bis 5 MB.',
    consent:
      'Ich darf diese Bilder verwenden und stimme zu, Text und Bilder an das aktuell ausgewählte Modell von Meta oder Cloudflare Workers AI zu senden.',
    privacy:
      'Vorlagen werden vor dem Senden auf höchstens 256×256 verkleinert und Metadaten entfernt. Diese Website speichert keine Beschreibungen oder Vorlagen. Nur mit deiner Zustimmung zur Veröffentlichung im Store werden Skin und Name für alle zum Download gespeichert. Dein zuletzt bearbeiteter unveröffentlichter Skin wird bis zu 30 Tage automatisch in diesem Browser gespeichert und dafür nicht an einen Server gesendet. „Neu beginnen“ löscht ihn. Lösche ihn auf gemeinsam genutzten Geräten nach Gebrauch. Die Verarbeitung nutzt je nach Einstellung die Meta API oder Cloudflare Workers AI; es gelten die Speicherbedingungen des jeweiligen Anbieters. Lade keine privaten oder sensiblen Daten hoch.',
    note: 'Classic hat 4px breite Arme, Slim 3px. Ziehe zum Drehen. Wähle beim Import im Spiel denselben Typ.',
    remove: 'Vorlage entfernen',
    webgl:
      '3D nicht verfügbar. Nutze einen WebGL-Browser. Du kannst das PNG unten speichern.',
    rotate: 'Automatisch drehen',
    limit:
      'Limit erreicht (1/Minute, 5/Tag pro Besucher; 100/Tag insgesamt). Versuche es später.',
    verify: 'Schließe die Überprüfung ab.',
    exampleNote:
      'Beispiel: ein Skin, den die KI bei Entwicklungstests tatsächlich erstellt hat. Das Ergebnis ist jedes Mal anders.',
    promptExamplesTitle: 'Mit einem Beispiel starten',
    promptExampleLabels: [
      'Entdecker',
      'Sternguckerin',
      'Laubfrosch-Kurier',
      'Fuchs-Bäcker',
    ],
    promptExamples: [
      'Kurzes kastanienbraunes Haar, blaue Augen, eine dunkelgrüne Entdeckerjacke, ein goldener Schal, eine marineblaue Hose und braune Stiefel. Ein kleiner Lederrucksack auf dem Rücken. Auch an Ärmelbündchen und Kragen die erhabene Außenebene verwenden.',
      'Eine Sternguckerin mit langem silbernem Haar und violetten Augen. Eine nachtblaue Robe mit goldenen Sternstickereien, weiße Handschuhe und ein kleines Messingfernrohr an der Hüfte. Kapuze und Robensaum als erhabene Außenebene.',
      'Ein Kurier nach dem Vorbild eines Laubfroschs. Eine hellgrüne Kapuze mit runden Augen, ein gelber Regenmantel, ein hellblaues Hemd, eine rote Umhängetasche und marineblaue Gummistiefel. Die Augen auf der Kapuze und den Mantelsaum mit der erhabenen Außenebene darstellen.',
      'Ein Fuchs-Bäcker mit orangefarbenem Fell. Weiße Schnauze, Ohren mit schwarzen Spitzen, eine cremefarbene Kochjacke, eine weinrote Schürze, eine kleine Weizenähre in der Brusttasche und braune Schuhe. Ohren und Schürze mit der Außenebene leicht hervorheben.',
    ],
    faceNames: ['Oben', 'Unten', 'Rechts', 'Vorne', 'Links', 'Hinten'],
    layerNames: ['Basis', 'Außen'],
  },
  ru: {
    title: 'Мастер скинов',
    intro:
      'Превратите идею в свой скин. Создайте его по картинке или описанию и осмотрите со всех сторон.',
    model: 'Тип рук',
    reference: 'Образец (необязательно · PNG / JPEG / WebP, до 5 МБ)',
    prompt: 'Опишите желаемый скин',
    generate: 'Создать',
    generating: 'Создаём ваш скин',
    elapsed: 'Прошло времени',
    waiting: 'Ожидаем результат. Не закрывайте эту страницу.',
    download: 'Сохранить PNG 64×64',
    clear: 'Начать заново',
    draftSaved:
      'Этот скин автоматически сохраняется в этом браузере. Кнопка «Начать заново» удаляет его.',
    draftRestored:
      'Прошлый скин восстановлен. Кнопка «Начать заново» удаляет его.',
    draftFailed: 'Автосохранение недоступно. Сохраните PNG.',
    preview: 'Осмотреть скин',
    empty: 'Создайте скин, чтобы увидеть результат здесь.',
    busy: 'Создаём. Это может занять 1–4 минуты.',
    ready: 'Готово.',
    disabled: 'Генерация ИИ сейчас недоступна.',
    requestId: 'ID обращения',
    error:
      'Не удалось создать скин. Предыдущий скин сохранён. Если ошибка повторяется, сообщите ID обращения.',
    refunded: 'Эта неудачная попытка не учитывается в дневном лимите.',
    invalid: 'Выберите образец PNG, JPEG или WebP размером до 5 МБ.',
    consent:
      'У меня есть право использовать эти изображения, и я согласен отправить текст и изображения выбранной модели Meta или Cloudflare Workers AI.',
    privacy:
      'Перед отправкой образцы уменьшаются до 256×256, метаданные удаляются. Сайт не хранит описания и образцы. Только с вашего согласия на публикацию в магазине скин и его название сохраняются для скачивания всеми. Последний неопубликованный скин автоматически сохраняется в этом браузере до 30 дней и не отправляется для этого на сервер. Кнопка «Начать заново» удаляет его. На общем устройстве удалите его после работы. Обработка выполняется через Meta API или Cloudflare Workers AI в зависимости от настройки; применяются условия хранения данных выбранного поставщика. Не загружайте личные или конфиденциальные данные.',
    note: 'У Classic руки шириной 4px, у Slim — 3px. Перетаскивайте для вращения. При импорте в игру выберите тот же тип.',
    remove: 'Убрать образец',
    webgl:
      '3D недоступно. Используйте браузер с WebGL. PNG ниже можно сохранить.',
    rotate: 'Автовращение',
    limit:
      'Достигнут лимит (1/минуту, 5/день на посетителя; всего 100/день). Попробуйте позже.',
    verify: 'Завершите проверку.',
    exampleNote:
      'Пример: скин, который ИИ действительно создал при проверке во время разработки. Результат каждый раз разный.',
    promptExamplesTitle: 'Выбрать пример',
    promptExampleLabels: [
      'Исследователь',
      'Звездочёт',
      'Лягушка-курьер',
      'Лис-пекарь',
    ],
    promptExamples: [
      'Короткие каштановые волосы, голубые глаза, тёмно-зелёная куртка исследователя, золотистый шарф, тёмно-синие брюки и коричневые ботинки. На спине маленький кожаный рюкзак. На манжетах и воротнике тоже использовать объёмный внешний слой.',
      'Звездочёт с длинными серебристыми волосами и фиолетовыми глазами. Тёмно-синяя мантия с вышитыми золотыми звёздами, белые перчатки и маленькая латунная подзорная труба на поясе. Капюшон и подол мантии сделать объёмным внешним слоем.',
      'Курьер в образе квакши. Салатовый капюшон с круглыми глазами, жёлтый дождевик, голубая рубашка, красная сумка через плечо и тёмно-синие резиновые сапоги. Глаза на капюшоне и подол дождевика показать объёмным внешним слоем.',
      'Лис-пекарь с рыжей шерстью. Белая мордочка, уши с чёрными кончиками, кремовый поварской китель, бордовый фартук, маленький пшеничный колосок в нагрудном кармане и коричневые туфли. Уши и фартук слегка приподнять внешним слоем.',
    ],
    faceNames: ['Верх', 'Низ', 'Справа', 'Спереди', 'Слева', 'Сзади'],
    layerNames: ['Базовый', 'Внешний'],
  },
} satisfies Record<Locale, { title: string; [key: string]: string | string[] }>
export function getSkinMakerUi(locale: Locale) {
  return copy[locale]
}
