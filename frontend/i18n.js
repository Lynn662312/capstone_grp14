const translations = [
['Overview','Ringkasan','概览'],['Find Support','Cari Sokongan','查找支持'],['Care Navigator','Panduan Penjagaan','护理导航'],['Knowledge Assistant','Pembantu Pengetahuan','知识助手'],['Care Circles','Kumpulan Penjagaan','护理圈'],['Daily Care Logs','Log Penjagaan Harian','每日护理日志'],['Admin Console','Konsol Pentadbir','管理员控制台'],
['DEMENTIA CARE SUPPORT','SOKONGAN PENJAGAAN DEMENSIA','失智症护理支持'],['WORKSPACE','RUANG KERJA','工作区'],['Administrator','Pentadbir','管理员'],['Caregiver','Penjaga','护理者'],['Sign in','Log masuk','登录'],['Sign out','Log keluar','退出登录'],['Register','Daftar','注册'],['Create account','Cipta akaun','创建账号'],['Please wait...','Sila tunggu...','请稍候…'],['YOUR CARE COMPANION','TEMAN PENJAGAAN ANDA','您的护理伙伴'],['Better care begins with better support.','Penjagaan lebih baik bermula dengan sokongan yang lebih baik.','更好的护理始于更好的支持。'],['One place for reliable navigation, caregiving knowledge, and shared daily care.','Satu tempat untuk panduan, pengetahuan penjagaan dan penjagaan harian bersama.','在这里获取护理导航、知识和日常协作支持。'],['CARE WITH CONFIDENCE','PENJAGAAN DENGAN YAKIN','安心护理'],['Every small act of care','Setiap tindakan kecil','每一份细心照料'],['makes a difference.','membawa perubahan.','都能带来改变。'],['Explore support services, find practical information, and stay connected with your care team — all in one place.','Terokai perkhidmatan sokongan, dapatkan maklumat praktikal dan kekal berhubung dengan pasukan penjagaan anda.','查找支持服务和实用信息，与护理团队保持联系。'],['Explore resources','Terokai sumber','浏览资源'],['Find guided support','Cari panduan sokongan','获取护理指引'],['Support resources','Sumber sokongan','支持资源'],['Knowledge guides','Panduan pengetahuan','知识指南'],['Your care circles','Kumpulan penjagaan anda','您的护理圈'],['Tasks completed','Tugas selesai','已完成任务'],['How can we help today?','Bagaimana kami boleh membantu hari ini?','今天需要什么帮助？'],['Choose a starting point for your next step.','Pilih titik permulaan untuk langkah seterusnya.','选择一个入口，开始下一步。'],['Find nearby support','Cari sokongan berdekatan','查找附近支持'],['Browse care services and community resources by location and needs.','Semak perkhidmatan dan sumber komuniti mengikut lokasi dan keperluan.','按地点和需求浏览护理服务与社区资源。'],['Explore directory','Terokai direktori','浏览目录'],['Navigate care needs','Panduan keperluan penjagaan','了解护理需求'],['Explore resources by care stage and the kind of help you need.','Terokai sumber mengikut tahap penjagaan dan bantuan yang diperlukan.','根据护理阶段和需求查找资源。'],['Get started','Mula','开始'],['Ask the knowledge base','Tanya pangkalan pengetahuan','咨询知识库'],['Find document-based information on common caregiving questions.','Cari maklumat berasaskan dokumen tentang soalan penjagaan.','从文档中查找常见护理问题的信息。'],['Ask a question','Tanya soalan','提出问题'],['Featured support resources','Sumber sokongan pilihan','精选支持资源'],['View all','Lihat semua','查看全部'],['Care plan at a glance','Ringkasan pelan penjagaan','护理计划概览'],['Open Care Circles','Buka Kumpulan Penjagaan','打开护理圈'],['Set up a circle','Cipta kumpulan','创建护理圈'],['GENTLE REMINDER','PERINGATAN MESRA','温馨提醒'],['Care for yourself, too.','Jaga diri anda juga.','也请照顾好自己。'],['Read care guides','Baca panduan penjagaan','阅读护理指南'],['RESOURCE DIRECTORY','DIREKTORI SUMBER','资源目录'],['Find the right support','Cari sokongan yang sesuai','查找合适的支持'],['Explore facilities, community services, and support options by need and location.','Terokai kemudahan dan perkhidmatan komuniti mengikut keperluan dan lokasi.','按需求和地点查找机构、社区服务和支持。'],['Search services, locations, care types...','Cari perkhidmatan, lokasi, jenis penjagaan...','搜索服务、地点或护理类型…'],['LOCATION','LOKASI','地点'],['SUPPORT TYPE','JENIS SOKONGAN','支持类型'],['CARE STAGE','TAHAP PENJAGAAN','护理阶段'],['All locations','Semua lokasi','所有地点'],['All types','Semua jenis','所有类型'],['All stages','Semua tahap','所有阶段'],['Clear filters','Kosongkan penapis','清除筛选'],['Available resources','Sumber tersedia','可用资源'],['No matching resources','Tiada sumber yang sepadan','没有匹配的资源'],['Try changing the city, support type, or search terms.','Cuba ubah bandar, jenis sokongan atau kata carian.','请尝试更改城市、支持类型或搜索词。'],['View details','Lihat butiran','查看详情'],['Pending verification','Menunggu pengesahan','待验证'],['Verified','Disahkan','已验证'],['Mild','Ringan','轻度'],['Moderate','Sederhana','中度'],['Severe','Teruk','重度'],['Clinic','Klinik','诊所'],['Day Care','Penjagaan Siang','日间护理'],['Community Support','Sokongan Komuniti','社区支持'],['Home Care','Penjagaan di Rumah','居家护理'],['Respite Care','Penjagaan Sementara','喘息护理'],['General support','Sokongan umum','一般支持'],['Finding services','Mencari perkhidmatan','查找服务'],['Daily care','Penjagaan harian','日常护理'],['Safety at home','Keselamatan di rumah','居家安全'],['Caregiver wellbeing','Kesejahteraan penjaga','护理者身心健康'],
['PERSONALIZED DISCOVERY','PENEROKAAN DIPERIBADIKAN','个性化探索'],['Care needs navigator','Panduan keperluan penjagaan','护理需求导航'],['Choose a care stage and support need to explore relevant resources and guides.','Pilih tahap penjagaan dan keperluan untuk mencari sumber dan panduan.','选择护理阶段和支持需求，查找相关资源与指南。'],['Care stage','Tahap penjagaan','护理阶段'],['What stage has a clinician identified?','Apakah tahap yang dikenal pasti oleh doktor?','临床医生评估的护理阶段是什么？'],['Use an existing clinical assessment. The website cannot determine a dementia stage.','Gunakan penilaian klinikal sedia ada. Laman ini tidak dapat menentukan tahap demensia.','请使用已有的临床评估结果；本网站无法判断失智症阶段。'],['Early-stage support','Sokongan peringkat awal','早期支持'],['Increasing daily assistance','Bantuan harian yang bertambah','需要更多日常协助'],['High-support care needs','Keperluan penjagaan intensif','需要较高程度的护理支持'],['Your priorities','Keutamaan anda','您的首要需求'],['What kind of support would help?','Apakah jenis sokongan yang diperlukan?','您需要哪类支持？'],['Find recommended resources','Cari sumber yang disyorkan','查找推荐资源'],['Finding support...','Mencari sokongan...','正在查找支持…'],['Your support pathway','Laluan sokongan anda','您的支持路径'],['Relevant care guides','Panduan penjagaan berkaitan','相关护理指南'],['Possible resources','Sumber yang mungkin sesuai','可能适合的资源'],['No documents for this selection.','Tiada dokumen untuk pilihan ini.','此选项暂无文档。'],['This is guided browsing, not diagnosis, clinical staging or emergency triage. Care stages are based on professional evaluation.','Ini ialah panduan carian, bukan diagnosis, penentuan tahap klinikal atau triage kecemasan. Tahap penjagaan berdasarkan penilaian profesional.','此功能仅提供浏览指引，不用于诊断、临床分期或急诊分诊。护理阶段应由专业人员评估。'],
['CAREGIVING KNOWLEDGE','PENGETAHUAN PENJAGAAN','护理知识'],['Knowledge assistant','Pembantu pengetahuan','知识助手'],['Ask a question and explore source-linked information from the caregiving document library.','Tanya soalan dan terokai maklumat bersumber daripada perpustakaan penjagaan.','提问并浏览护理文档库中的来源信息。'],['Knowledge library','Perpustakaan pengetahuan','知识库'],['Start with practical caregiving topics.','Mulakan dengan topik penjagaan praktikal.','从实用的护理主题开始。'],['CareBridge Knowledge Assistant','Pembantu Pengetahuan CareBridge','CareBridge 知识助手'],['Document-grounded answers','Jawapan berasaskan dokumen','基于文档的回答'],['RETRIEVED SOURCES','SUMBER YANG DICARI','检索来源'],['Ask a caregiving question...','Tanya soalan tentang penjagaan...','输入护理相关问题…'],['Send','Hantar','发送'],['Information only · No diagnosis or prescriptions · Seek professional help for urgent concerns','Maklumat sahaja · Bukan diagnosis atau preskripsi · Dapatkan bantuan profesional untuk perkara mendesak','仅供参考 · 不提供诊断或处方 · 紧急情况请寻求专业帮助'],
['SHARED CARE','PENJAGAAN BERSAMA','共同护理'],['Coordinate care, divide responsibilities and stay connected with people you trust.','Selaras penjagaan, bahagikan tanggungjawab dan kekal berhubung dengan orang yang dipercayai.','协调护理、分配责任，并与信任的人保持联系。'],['Your care circle, your team','Kumpulan dan pasukan penjagaan anda','您的护理圈与团队'],['Your care teams','Pasukan penjagaan anda','您的护理团队'],['Only invited registered members can access a circle.','Hanya ahli berdaftar yang dijemput boleh mengakses kumpulan.','只有受邀的注册成员可以访问护理圈。'],['Shared tasks','Tugas bersama','共享任务'],['Keep track of the next care activities.','Jejaki aktiviti penjagaan seterusnya.','跟踪接下来的护理事项。'],['Add','Tambah','添加'],['No due date','Tiada tarikh akhir','无截止日期'],['No tasks yet','Belum ada tugas','暂无任务'],['Create your first shared care task above.','Cipta tugas penjagaan pertama anda di atas.','在上方创建第一个共享护理任务。'],['Create a care circle','Cipta kumpulan penjagaan','创建护理圈'],['Create a circle','Cipta kumpulan','创建护理圈'],['Circle name','Nama kumpulan','护理圈名称'],['Care recipient (nickname only)','Penerima penjagaan (nama panggilan sahaja)','护理对象（仅填昵称）'],['Optional nickname','Nama panggilan pilihan','可选昵称'],['Clinician-assessed stage','Tahap dinilai oleh doktor','临床评估阶段'],['Not specified','Tidak dinyatakan','未指定'],['Create Care Circle','Cipta Kumpulan Penjagaan','创建护理圈'],['Invite registered member','Jemput ahli berdaftar','邀请注册成员'],['Add an existing account by email.','Tambah akaun sedia ada melalui e-mel.','通过邮箱添加已有账号。'],['Member email','E-mel ahli','成员邮箱'],['Add member','Tambah ahli','添加成员'],['DAILY CARE TRACKING','PEMANTAUAN PENJAGAAN HARIAN','日常护理记录'],['Daily care logs','Log penjagaan harian','每日护理日志'],['Record day-to-day observations and share a clear, organized update with your care circle.','Catat pemerhatian harian dan kongsikan dengan kumpulan penjagaan anda.','记录日常观察并与护理圈分享。'],['Keep daily care notes together','Simpan nota penjagaan harian bersama','集中管理每日护理记录'],['New daily entry','Catatan harian baharu','新增每日记录'],['Date','Tarikh','日期'],['General mood','Suasana hati','总体情绪'],['Calm','Tenang','平静'],['Content','Puas','愉快'],['Restless','Gelisah','焦躁'],['Tired','Letih','疲倦'],['Uncertain','Tidak pasti','不确定'],['Other','Lain-lain','其他'],['Meals & hydration','Makanan dan minuman','饮食与饮水'],['Behaviour observations','Pemerhatian tingkah laku','行为观察'],['Daily activities','Aktiviti harian','日常活动'],['Additional notes','Nota tambahan','补充备注'],['Save care log','Simpan log penjagaan','保存护理日志'],['Previous entries','Catatan terdahulu','历史记录'],['No entries yet','Belum ada catatan','暂无记录'],['No care circle selected','Tiada kumpulan penjagaan dipilih','未选择护理圈'],
['PLATFORM MANAGEMENT','PENGURUSAN PLATFORM','平台管理'],['Admin console','Konsol pentadbir','管理员控制台'],['Maintain the support directory, review pending listings and add knowledge documents.','Urus direktori sokongan, semak senarai dan tambah dokumen pengetahuan.','维护支持资源目录、审核条目并添加知识文档。'],['Users','Pengguna','用户'],['Resources','Sumber','资源'],['Knowledge docs','Dokumen pengetahuan','知识文档'],['Add support resource','Tambah sumber sokongan','添加支持资源'],['New entries start as unverified.','Entri baharu bermula sebagai belum disahkan.','新条目默认为未验证。'],['Resource name','Nama sumber','资源名称'],['City','Bandar','城市'],['Resource type','Jenis sumber','资源类型'],['Description','Penerangan','描述'],['Add resource','Tambah sumber','添加资源'],['Review resources','Semak sumber','审核资源'],['Mark verified','Tandakan disahkan','标记为已验证'],['Unverify','Batalkan pengesahan','取消验证'],['Pending','Menunggu','待审核'],['Add a knowledge document','Tambah dokumen pengetahuan','添加知识文档'],['Document title','Tajuk dokumen','文档标题'],['Topic','Topik','主题'],['Content','Kandungan','内容'],['Add document','Tambah dokumen','添加文档'],['General','Umum','一般'],['Communication','Komunikasi','沟通'],['Safety','Keselamatan','安全'],['Sleep','Tidur','睡眠'],['Support','Sokongan','支持'],['Planning','Perancangan','规划'],
['Welcome to CareBridge','Selamat datang ke CareBridge','欢迎使用 CareBridge'],['Create your account','Cipta akaun anda','创建账号'],['Keep your care team organized and supported.','Pastikan pasukan penjagaan anda teratur dan disokong.','让您的护理团队保持有序与联系。'],['Full name','Nama penuh','姓名'],['Your name','Nama anda','您的姓名'],['Email address','Alamat e-mel','电子邮箱'],['Password','Kata laluan','密码'],['At least 8 characters','Sekurang-kurangnya 8 aksara','至少 8 个字符'],['Enter password','Masukkan kata laluan','输入密码'],['Close details','Tutup butiran','关闭详情'],['Admin verified','Disahkan pentadbir','管理员已验证'],['Verification pending','Menunggu pengesahan','等待验证'],['Address not provided','Alamat tidak diberikan','未提供地址'],['Source not supplied','Sumber tidak diberikan','未提供来源'],['Sign in to continue','Log masuk untuk meneruskan','登录后继续'],['Administrator access required','Akses pentadbir diperlukan','需要管理员权限'],['Create a free account or sign in to manage your shared care information. Your data is private to circle members.','Cipta akaun atau log masuk untuk mengurus maklumat penjagaan bersama.','创建账号或登录，以管理共享护理信息。'],['Designed for dementia care support · Not a medical device','Direka untuk sokongan penjagaan demensia · Bukan alat perubatan','为失智症护理支持而设计 · 非医疗器械']
];
const dictionary = Object.fromEntries(translations.map(([en, ms, zh]) => [en, {ms, zh}]));
window.carebridgeTranslate = function (value) {
  const language = localStorage.getItem('carebridge_language') || 'en';
  if (language === 'en' || typeof value !== 'string') return value;
  const trimmed = value.trim();
  if (dictionary[trimmed]) return value.replace(trimmed, dictionary[trimmed][language]);
  return value;
};
translations.push(
['Language changes the interface. Resource descriptions, knowledge documents, user entries and assistant answers remain in their original language.','Bahasa menukar antara muka. Huraian sumber, dokumen, catatan pengguna dan jawapan pembantu kekal dalam bahasa asal.','语言切换仅适用于界面。资源描述、知识文档、用户记录及助手回答保留原始语言。'],
['New task (e.g. prepare appointment notes)','Tugas baharu (cth. sediakan nota janji temu)','新任务（例如准备就诊笔记）'],['e.g. My Family Care Team','cth. Pasukan Penjagaan Keluarga','例如：我的家庭护理团队'],['Non-sensitive daily observations','Pemerhatian harian yang tidak sensitif','非敏感的日常观察'],['Non-diagnostic observations or triggers','Pemerhatian atau pencetus bukan diagnostik','非诊断性的观察或诱因'],['Walk, games, conversation, rest...','Berjalan, permainan, perbualan, rehat...','散步、游戏、交谈、休息…'],['Official facility name','Nama rasmi kemudahan','机构正式名称'],['Brief description and services','Penerangan ringkas dan perkhidmatan','简要描述及服务'],['Caregiving guide title','Tajuk panduan penjagaan','护理指南标题'],['Paste reviewed source material; include bibliographic details in your final system.','Tampal bahan sumber yang disemak; sertakan maklumat rujukan dalam sistem akhir.','粘贴经过审核的资料；最终系统中应包含来源详情。'],['Hello! I can help you find relevant information from the caregiving knowledge base. Ask about daily routines, home safety, communication or caregiver support.','Halo! Saya boleh membantu mencari maklumat dalam pangkalan pengetahuan penjagaan. Tanyakan tentang rutin, keselamatan rumah, komunikasi atau sokongan penjaga.','您好！我可以从护理知识库中查找相关信息。您可以询问日常安排、居家安全、沟通或护理者支持。'],['How can I improve home safety?','Bagaimana saya boleh meningkatkan keselamatan di rumah?','如何改善居家安全？'],['Tips for repeated questions','Petua untuk soalan berulang','如何应对重复提问'],['How can caregivers avoid burnout?','Bagaimana penjaga boleh mengelakkan keletihan melampau?','护理者如何避免过度疲惫？'],['Search services, locations, care types...','Cari perkhidmatan, lokasi, jenis penjagaan...','搜索服务、地点或护理类型…']
);
for (const [en, ms, zh] of translations) dictionary[en] = {ms, zh};

const editorialTranslations = [
    ['CareBridge home', 'Laman utama CareBridge', 'CareBridge 首页'],
    ['Home', 'Laman utama', '首页'],
    ['Find support', 'Cari sokongan', '查找照护支持'],
    ['Care navigator', 'Panduan navigasi penjagaan', '照护导航'],
    ['Care guides', 'Panduan penjagaan', '照护指南'],
    ['My care', 'Penjagaan saya', '我的照护'],
    ['For families and caregivers', 'Untuk keluarga dan penjaga', '面向家人和照护者'],
    ['Find local', 'Cari perkhidmatan', '查找本地'],
    ['dementia care', 'penjagaan demensia setempat', '失智症照护'],
    ['Find day care, home care and community support for someone you care for.', 'Cari penjagaan harian, penjagaan di rumah dan sokongan komuniti untuk insan tersayang.', '为家人查找日间照护、居家照护和社区支持。'],
    ['Browse the directory', 'Lihat direktori', '浏览资源目录'],
    ['An older woman and a boy talking together', 'Seorang wanita warga emas berbual dengan seorang budak lelaki', '一位长者和一名男孩交谈'],
    ['Photo by', 'Foto oleh', '摄影'],
    ['Help with daily care', 'Bantuan penjagaan harian', '日常照护支持'],
    ['Explore resources by the stage identified by a clinician.', 'Terokai sumber mengikut tahap yang dikenal pasti oleh pakar klinikal.', '按临床人员确认的照护阶段查找资源。'],
    ['Browse topics about communication and daily care.', 'Lihat topik komunikasi dan penjagaan harian.', '浏览沟通方法和日常照护主题。'],
    ['Care circles', 'Kumpulan penjagaan', '照护圈'],
    ['Share responsibilities and daily observations with family.', 'Kongsi tanggungjawab dan pemerhatian harian dengan keluarga.', '与家人分工并分享日常观察。'],
    ['Find a care service', 'Cari perkhidmatan penjagaan', '查找照护服务'],
    ['Location', 'Lokasi', '地点'],
    ['Support type', 'Jenis sokongan', '支持类型'],
    ['Care stage', 'Tahap penjagaan', '照护阶段'],
    ['Search services', 'Cari perkhidmatan', '搜索服务'],
    ['Keyword', 'Kata kunci', '关键词'],
    ['result', 'hasil', '条结果'],
    ['results', 'hasil', '条结果'],
    ['Loading resources', 'Memuatkan sumber', '正在加载资源'],
    ['Resources unavailable', 'Sumber tidak tersedia', '资源暂不可用'],
    ['The directory could not load.', 'Direktori tidak dapat dimuatkan.', '目录加载失败。'],
    ['Try again', 'Cuba lagi', '重试'],
    ['Help', 'Bantuan', '帮助'],
];
for (const [en, ms, zh] of editorialTranslations) dictionary[en] = {ms, zh};

const workspaceTranslations = [
  ['Care schedule','Jadual penjagaan','照护日程'],
  ['Plan and track tasks for your care circle.','Rancang dan jejaki tugas kumpulan penjagaan anda.','为照护圈安排并跟进任务。'],
  ['Sign in to view your care schedule','Log masuk untuk melihat jadual penjagaan','登录后查看照护日程'],
  ['Create one from Care Circles to schedule tasks.','Cipta kumpulan penjagaan untuk menjadualkan tugas.','先在照护圈建立小组，再安排任务。'],
  ['Task calendar','Kalendar tugas','任务日历'],
  ['Previous month','Bulan sebelumnya','上个月'],
  ['Next month','Bulan seterusnya','下个月'],
  ['Today','Hari ini','今天'],
  ['Care tasks','Tugas penjagaan','照护任务'],
  ['All dates','Semua tarikh','所有日期'],
  ['No date','Tiada tarikh','未设日期'],
  ['No tasks for this view.','Tiada tugas dalam paparan ini.','当前没有任务。'],
  ['Task name','Nama tugas','任务名称'],
  ['Due date','Tarikh akhir','截止日期'],
  ['Add task','Tambah tugas','添加任务'],
  ['Chatbot','Chatbot','聊天助手'],
  ['Care chatbot','Chatbot penjagaan','照护聊天助手'],
  ['Open chatbot','Buka chatbot','打开聊天助手'],
  ['Close chatbot','Tutup chatbot','关闭聊天助手'],
  ['Chat settings','Tetapan sembang','聊天设置'],
  ['Ask questions about everyday dementia care.','Tanya tentang penjagaan demensia harian.','询问失智症日常照护相关问题。'],
  ['Browse the caregiving document library.','Layari pustaka dokumen penjagaan.','浏览照护资料库。'],
  ['About this assistant','Perihal pembantu ini','关于这个助手'],
  ['Answers may include excerpts from the CareBridge library.','Jawapan mungkin mengandungi petikan daripada pustaka CareBridge.','回答可能包含 CareBridge 资料库摘录。'],
  ['With a signed-in account, relevant authorized care records can inform answers.','Selepas log masuk, rekod penjagaan yang dibenarkan boleh membantu pembantu menjawab.','登录后，助手可以参考有权访问的相关照护记录。'],
  ['If an AI provider is configured, questions, recent messages, summaries and relevant excerpts may be sent to it.','Jika penyedia AI dikonfigurasikan, soalan, mesej terkini, ringkasan dan petikan berkaitan mungkin dihantar kepadanya.','若已配置 AI 服务，问题、近期对话、摘要及相关摘录可能会发送给该服务。'],
  ['Use configured AI provider','Gunakan penyedia AI yang dikonfigurasikan','使用已配置的 AI 服务'],
  ['Conversation','Perbualan','对话'],
  ['Caregiving question','Soalan penjagaan','照护问题'],
  ['Klang Valley area map','Peta kawasan Lembah Klang','巴生谷地区地图'],
  ['Street map','Peta jalan','街道地图'],
  ['Area overview','Gambaran keseluruhan kawasan','地区概览'],
  ['Markers indicate city centres.','Penanda menunjukkan pusat bandar.','标记代表各城市中心。'],
  ['OpenStreetMap street map of Klang Valley','Peta jalan OpenStreetMap Lembah Klang','巴生谷 OpenStreetMap 街道地图'],
  ['Sign in to CareBridge','Log masuk ke CareBridge','登录 CareBridge'],
  ['This action is available in the project version.','Tindakan ini tersedia dalam versi projek.','请在项目版中使用此功能。'],
];
for (const [en, ms, zh] of workspaceTranslations) dictionary[en] = {ms, zh};
document.documentElement.lang = localStorage.getItem('carebridge_language') === 'zh' ? 'zh-Hans' : (localStorage.getItem('carebridge_language') || 'en');
translations.push(
['Create a Care Circle to start coordinating tasks with family members.','Cipta kumpulan penjagaan untuk menyelaras tugas bersama keluarga.','创建护理圈，开始与家人协调护理任务。'],['Rest, regular breaks, and sharing responsibilities can make caregiving more sustainable.','Rehat dan perkongsian tanggungjawab membantu penjagaan yang berterusan.','休息、定期放松和分担责任有助于持续护理。'],['Create your first shared care task above.','Cipta tugas penjagaan bersama yang pertama di atas.','在上方创建第一个共享护理任务。'],['Start by creating a private space for your care team.','Mulakan dengan mencipta ruang peribadi untuk pasukan penjagaan anda.','首先为您的护理团队创建私人空间。'],['Documents remain unreviewed until a separate clinical/source review process is completed.','Dokumen kekal belum disemak sehingga semakan klinikal dan sumber selesai.','文档须完成独立的临床和来源审核后才能视为已审核。'],['Care recipient not specified','Penerima penjagaan tidak dinyatakan','未指定护理对象'],['No mood','Tiada suasana hati','未填写情绪'],['Content (mood)','Puas','愉快'],['Flexible','Fleksibel','时间灵活'],['Searching the knowledge base','Mencari dalam pangkalan pengetahuan','正在搜索知识库'],['Offline retrieval excerpts (LLM not configured)','Petikan carian luar talian (LLM tidak dikonfigurasi)','离线检索摘要（未配置大语言模型）'],['LLM generated with retrieved context','Dijana LLM menggunakan konteks yang dicari','由语言模型根据检索内容生成'],['Incorrect email or password','E-mel atau kata laluan salah','邮箱或密码不正确'],['This email is already registered','E-mel ini sudah didaftarkan','该邮箱已注册'],['Please sign in first','Sila log masuk dahulu','请先登录'],['Enter your email and password.','Masukkan e-mel dan kata laluan anda.','请输入邮箱和密码。'],['Signed out.','Telah log keluar.','已退出登录。'],['Care Circle created.','Kumpulan penjagaan telah dicipta.','护理圈已创建。'],['Registered member added.','Ahli berdaftar telah ditambah.','已添加注册成员。'],['Task added.','Tugas telah ditambah.','任务已添加。'],['Care log saved.','Log penjagaan telah disimpan.','护理日志已保存。'],['Resource added — pending verification.','Sumber ditambah — menunggu pengesahan.','资源已添加，等待验证。'],['Verification status updated.','Status pengesahan dikemas kini.','验证状态已更新。']
);
for (const [en, ms, zh] of translations) dictionary[en] = {ms, zh};
translations.push(
["You're not alone.",'Anda tidak bersendirian.','您并不孤单。'],['Find resources, share care responsibilities, and feel supported.','Cari sumber, kongsi tanggungjawab dan dapatkan sokongan.','查找资源、分担护理责任，获得支持。'],['Explore knowledge','Terokai pengetahuan','探索知识'],['No entries yet','Belum ada catatan','暂无记录'],['Add your first daily care log to see it here.','Tambah log penjagaan harian pertama untuk melihatnya di sini.','添加第一条护理日志后将在此显示。'],['Create one from Care Circles before writing a care log.','Cipta kumpulan penjagaan sebelum menulis log.','请先在护理圈中创建一个护理圈。'],['Your path starts here','Laluan anda bermula di sini','您的护理路径从这里开始'],['Choose your needs on the left and select Find recommended resources.','Pilih keperluan di sebelah kiri dan cari sumber yang disyorkan.','在左侧选择需求，然后查找推荐资源。'],['stage','tahap','阶段'],['By','Oleh','记录人'],['Meals:','Makanan:','饮食：'],['Vitals:','Tanda vital:','生命体征：'],['Behaviours:','Tingkah laku:','行为：'],['Activities:','Aktiviti:','活动：'],['Notes:','Nota:','备注：'],['For','Untuk','护理圈：'],['notes in this circle','catatan dalam kumpulan ini','条护理圈记录'],['No tasks yet','Belum ada tugas','暂无任务'],['New entries start as unverified.','Entri baharu bermula sebagai belum disahkan.','新条目默认为未验证。'],['Knowledge document added. Source review is still required.','Dokumen pengetahuan ditambah. Semakan sumber masih diperlukan.','知识文档已添加，仍需审核来源。']
);
for (const [en, ms, zh] of translations) dictionary[en] = {ms, zh};
translations.push(
['Main navigation','Navigasi utama','主导航'],['See your care dashboard','Lihat papan pemuka penjagaan','查看护理概览'],['Search care services','Cari perkhidmatan penjagaan','搜索护理服务'],['Explore support by care stage','Cari sokongan mengikut tahap penjagaan','按护理阶段查找支持'],['Ask about caregiving','Tanya tentang penjagaan','咨询护理相关问题'],['Coordinate with your care team','Selaras bersama pasukan penjagaan','与护理团队协作'],['Record daily observations','Catat pemerhatian harian','记录每日护理情况'],['Manage resources and guides','Urus sumber dan panduan','管理资源和指南']
);
for (const [en, ms, zh] of translations) dictionary[en] = {ms, zh};
translations.push(['No profile — general search','Tiada profil — carian umum','不选择患者，进行一般搜索'],['Research tutorials · original papers','Tutorial penyelidikan · artikel asal','研究教程 · 论文原文'],['Read original paper','Baca artikel asal','阅读论文原文'],['Read original paper ↗','Baca artikel asal ↗','阅读论文原文 ↗']);
for (const [en, ms, zh] of translations) dictionary[en] = {ms, zh};
translations.push(['Local BGE-M3 semantic retrieval','Carian semantik BGE-M3 setempat','本地 BGE-M3 语义检索']);
for (const [en, ms, zh] of translations) dictionary[en] = {ms, zh};
translations.push(
['Use care circle records for recommendations','Gunakan rekod kumpulan penjagaan untuk cadangan','使用护理圈记录推荐教程'],
['General search — do not use care records','Carian umum — jangan gunakan rekod penjagaan','普通搜索：不使用护理记录'],
['Sign in to use records from a care circle you belong to.','Log masuk untuk menggunakan rekod kumpulan penjagaan anda.','登录后可使用您所属护理圈的记录。'],
['Care stage:','Tahap penjagaan:','护理阶段：'],['Recent logs used:','Log terkini digunakan:','使用的近期日志数：']
);
for (const [en, ms, zh] of translations) dictionary[en] = {ms, zh};
translations.push(['Read original source','Baca sumber asal','阅读原始来源']);
for (const [en, ms, zh] of translations) dictionary[en] = {ms, zh};
translations.push(['Use configured external AI to compose the answer','Gunakan AI luaran yang dikonfigurasi untuk menyusun jawapan','使用已配置的外部 AI 生成回答'],['If enabled, your question and retrieved tutorial excerpts are sent to the configured provider (such as DeepSeek). Selected care logs remain on this server and are not sent. Do not include personal or sensitive information in your question.','Jika diaktifkan, soalan dan petikan tutorial dihantar kepada penyedia yang dikonfigurasi. Log penjagaan kekal pada pelayan ini. Jangan masukkan maklumat peribadi atau sensitif.','开启后，您的问题和检索到的教程摘要会发送给配置的服务商（如 DeepSeek）。所选护理日志保留在本服务器，不会发送。请勿在问题中填写个人或敏感信息。']);
for (const [en, ms, zh] of translations) dictionary[en] = {ms, zh};
translations.push(
['LLM authentication failed. Check the API key.','Pengesahan LLM gagal. Semak kunci API.','大模型身份验证失败，请检查 API Key。'],
['LLM account has insufficient balance or billing is unavailable.','Baki akaun tidak mencukupi atau pengebilan tidak tersedia.','大模型账户余额不足或计费不可用。'],
['LLM access denied. Check API key permissions.','Akses LLM ditolak. Semak kebenaran kunci API.','大模型拒绝访问，请检查 API Key 权限。'],
['LLM endpoint or model was not found. Check LLM_BASE_URL and LLM_MODEL.','Titik akhir atau model tidak ditemui. Semak konfigurasi.','找不到大模型接口或模型，请检查接口地址和模型名称。'],
['LLM rate limit reached. Wait and try again.','Had kadar LLM dicapai. Tunggu dan cuba lagi.','大模型请求过于频繁，请稍后重试。'],
['LLM request timed out. Check network and try again.','Permintaan LLM tamat masa. Semak rangkaian dan cuba lagi.','大模型请求超时，请检查网络后重试。'],
['Could not connect to the LLM provider. Check network settings.','Tidak dapat menyambung kepada penyedia LLM. Semak rangkaian.','无法连接大模型服务，请检查网络设置。'],
['LLM provider returned an error. Please try again later.','Penyedia LLM mengembalikan ralat. Cuba lagi kemudian.','大模型服务返回错误，请稍后重试。'],
['LLM provider returned an invalid response.','Penyedia LLM mengembalikan respons tidak sah.','大模型服务返回了无法识别的响应。'],
['LLM returned an empty answer. Check the configured model.','LLM mengembalikan jawapan kosong. Semak model.','大模型返回空回答，请检查模型配置。']
);
for (const [en, ms, zh] of translations) dictionary[en] = {ms, zh};
translations.push(['Assistant mode','Mod pembantu','助手模式'],['Automatic','Automatik','自动'],['Conversation','Perbualan','普通聊天'],['Care tutorials','Tutorial penjagaan','护理教程'],['Automatic mode routes caregiving questions to tutorials and everyday conversation to AI. Choose a mode if the result is not what you expected.','Mod automatik menggunakan tutorial untuk soalan penjagaan dan AI untuk perbualan biasa. Pilih mod jika perlu.','自动模式将护理问题送往教程检索，普通聊天交给 AI。结果不符合预期时，可以手动选择模式。'],['Conversation · No tutorials or care records used','Perbualan · Tiada tutorial atau rekod penjagaan digunakan','普通聊天 · 未使用教程或护理记录']);
for (const [en, ms, zh] of translations) dictionary[en] = {ms, zh};
translations.push(['Long-term summary saved','Ringkasan jangka panjang disimpan','长期摘要已保存'],['Could not save long-term summary','Ringkasan jangka panjang tidak dapat disimpan','长期摘要保存失败']);
for (const [en, ms, zh] of translations) dictionary[en] = {ms, zh};
translations.push(
['The assistant automatically uses your authorized care profile and recent records when relevant. Conversation history and saved summaries provide context.','Pembantu secara automatik menggunakan profil penjagaan dan rekod terkini yang dibenarkan apabila berkaitan. Sejarah perbualan dan ringkasan tersimpan memberikan konteks.','需要时，助手会自动使用您有权限访问的护理资料和近期记录，并结合聊天记录及已保存的摘要。'],['If your account has multiple care recipients, include the person\'s name when asking about their care. Recent care records stay on this server for retrieval; your question, recent messages, saved summary and retrieved tutorial excerpts may be sent to the AI provider.','Jika akaun anda mempunyai beberapa penerima penjagaan, nyatakan nama mereka dalam soalan. Rekod terkini kekal pada pelayan ini; soalan, mesej terkini, ringkasan dan petikan tutorial boleh dihantar kepada penyedia AI.','如果账号关联多位护理对象，请在护理问题中写明姓名。近期护理记录仅在本服务器用于检索；您的问题、近期聊天、已保存的摘要和检索到的教程片段可能发送给 AI 服务商。'],['Care record draft','Draf rekod penjagaan','护理记录草稿'],['Check the date and edit the observation before saving.','Semak tarikh dan sunting pemerhatian sebelum menyimpan.','请核对日期并修改记录内容，确认后保存。'],['Observation date','Tarikh pemerhatian','观察日期'],['Observation','Pemerhatian','观察记录'],['Confirm and save record','Sahkan dan simpan rekod','确认保存记录'],['Care record saved.','Rekod penjagaan disimpan.','护理记录已保存。'],['Edit care record','Sunting rekod penjagaan','编辑护理记录'],['Edit record','Sunting rekod','编辑记录'],['Save changes','Simpan perubahan','保存修改'],['Prepare care record','Sediakan rekod penjagaan','将这条消息整理成护理记录'],['Please review the draft before saving.','Sila semak draf sebelum menyimpan.','请检查草稿，确认后保存。'],['Care recipient profile','Profil penerima penjagaan','护理对象资料'],['Vitals','Tanda vital','体征'],['Try the family care question','Cuba soalan penjagaan keluarga','试用家属护理提问'],['Translated from the previous answer; sources shown are carried over.','Diterjemahkan daripada jawapan terdahulu; sumber yang dipaparkan dikekalkan.','根据上一条回答翻译，保留原有来源。'],['Sources from the previous answer','Sumber daripada jawapan terdahulu','上一条回答的来源'],["If your account has multiple care recipients, include the person's name when asking about their care. Your question, recent messages, saved summary and retrieved tutorial excerpts may be sent to the AI provider. When you explicitly request translation of a dated care record, its displayed fields are sent to the configured AI for translation.",'Jika akaun mempunyai beberapa penerima penjagaan, nyatakan nama dalam soalan. Soalan, mesej terkini, ringkasan dan petikan tutorial boleh dihantar kepada penyedia AI. Jika anda meminta terjemahan rekod bertarikh secara khusus, medan yang dipaparkan akan dihantar kepada AI.','如果账号关联多位护理对象，请在护理问题中写明姓名。问题、近期聊天、摘要和教程片段可能发送给 AI 服务商。当你明确要求翻译某一天的护理记录时，该条记录的显示字段会发送给已配置的 AI 翻译。'],['Explicitly request a translation and include the record date','Minta terjemahan secara jelas dan sertakan tarikh rekod','请明确提出翻译请求并写明记录日期'],['Please specify one record date as YYYY-MM-DD','Sila nyatakan satu tarikh rekod sebagai YYYY-MM-DD','请按 YYYY-MM-DD 格式写明一条记录的日期'],['Identify one care recipient before translating a record','Kenal pasti satu penerima penjagaan sebelum menterjemah rekod','翻译记录前请先写明护理对象'],['No care record was found for that date','Tiada rekod penjagaan pada tarikh tersebut','没有找到该日期的护理记录'],['More than one record exists on that date. Include its record ID, for example #123.','Terdapat beberapa rekod pada tarikh itu. Sertakan ID rekod, contohnya #123.','该日期有多条记录，请附上记录编号，例如 #123。'],['This record has no displayed text to translate','Rekod ini tidak mempunyai teks untuk diterjemahkan','这条记录没有可翻译的显示内容'],['This record is too long to translate in one request','Rekod ini terlalu panjang untuk diterjemahkan sekaligus','这条记录太长，无法一次翻译'],['Clear chat','Kosongkan perbualan','清空聊天'],['Clear this chat? Your saved long-term summary will remain.','Kosongkan perbualan ini? Ringkasan jangka panjang yang disimpan akan kekal.','清空当前聊天？已保存的长期摘要会保留。'],['Confirm clear','Sahkan kosongkan','确认清空'],['Follow-up','Soalan susulan','追问'],['Cancel','Batal','取消'],['View knowledge document text','Lihat teks dokumen pengetahuan','查看知识库文档内容'],['LLM generated from knowledge database documents','Dijana AI daripada dokumen pangkalan pengetahuan','由 AI 根据知识库数据库文档生成'],['Knowledge database document text','Teks dokumen pangkalan pengetahuan','知识库数据库文档内容'],['Selected knowledge document not found','Dokumen pengetahuan yang dipilih tidak ditemui','没有找到所选知识文档'],['Care guidance and conversation','Panduan penjagaan dan perbualan','护理指导与对话'],['AI assistant','Pembantu AI','AI 助手'],['The AI decides when care sources are needed and follows your requested response language.','AI menentukan bila sumber penjagaan diperlukan dan mengikut bahasa jawapan yang anda minta.','AI 会判断何时需要检索护理资料，并按您要求的语言回答。'],['Thinking','Sedang berfikir','正在思考'],['Care Agent','Ejen Penjagaan','护理助手'],['Find personalised support','Cari sokongan peribadi','查找个性化支持'],['PERSONALISED SUPPORT','SOKONGAN DIPERIBADIKAN','个性化护理支持'],['Find care guidance and coordinate support.','Cari panduan penjagaan dan selaraskan sokongan.','查找护理指南并协调支持。'],['Ask about care, explore services and organise tasks.','Tanya tentang penjagaan, terokai perkhidmatan dan urus tugas.','咨询护理问题、查找服务并管理任务。'],['Sign in to use Care Agent','Log masuk untuk menggunakan Ejen Penjagaan','登录后使用护理助手'],['Your selected care circle is accessed only with membership.','Hanya ahli boleh mengakses kumpulan penjagaan yang dipilih.','只有护理圈成员才能访问所选记录。'],['What would you like help with?','Apakah bantuan yang anda perlukan?','您需要什么帮助？'],['Choose a tool or let the assistant select one.','Pilih alat atau biarkan pembantu memilih.','选择工具，或让助手自动选择。'],['Care circle (optional)','Kumpulan penjagaan (pilihan)','护理圈（可选）'],['No care records','Tiada rekod penjagaan','不使用护理记录'],['Assistant tool','Alat pembantu','助手工具'],['Identify needs','Kenal pasti keperluan','识别需求'],['Recent care records','Rekod penjagaan terkini','查看近期护理记录'],['Summarise records','Ringkaskan rekod','护理记录摘要'],['Compare recent records','Bandingkan rekod terkini','对比近期记录'],['Find care tutorials','Cari tutorial penjagaan','查找护理教程'],['Find care services','Cari perkhidmatan penjagaan','查找护理机构'],['Prepare a care task','Sediakan tugas penjagaan','拟定护理任务'],['Prepare appointment questions','Sediakan soalan janji temu','整理预约问题'],['Task title','Tajuk tugas','任务名称'],['Question or request','Soalan atau permintaan','问题或需求'],['For example: find day care in Kuala Lumpur','Contohnya: cari penjagaan siang di Kuala Lumpur','例如：查找吉隆坡的日间护理服务'],['City (optional)','Bandar (pilihan)','城市（可选）'],['Service type (optional)','Jenis perkhidmatan (pilihan)','服务类型（可选）'],['Due date (optional)','Tarikh akhir (pilihan)','截止日期（可选）'],['Find support','Cari sokongan','查找支持'],['View saved items','Lihat item disimpan','查看我的收藏'],['Selected care records stay on this server. Keywords are not a diagnosis.','Rekod penjagaan kekal pada pelayan ini. Kata kunci bukan diagnosis.','所选护理记录保留在本服务器。关键词识别不构成诊断。'],['Assistant results','Hasil pembantu','助手结果'],['Sources and matching details are shown below.','Sumber dan butiran padanan ditunjukkan di bawah.','来源和匹配依据显示在下方。'],['Start with a question','Mulakan dengan soalan','从一个问题开始'],['Ask about care needs, resources or your care circle.','Tanya tentang keperluan, sumber atau kumpulan penjagaan.','询问护理需求、机构或护理圈。'],['Identified needs:','Keperluan dikenal pasti:','识别到的需求：'],['Choose a city to narrow the results.','Pilih bandar untuk mengecilkan hasil.','选择城市以缩小搜索范围。'],['Suggested service filter:','Penapis perkhidmatan dicadangkan:','建议的服务筛选：'],['Recorded mentions, not a diagnosis','Catatan disebut, bukan diagnosis','记录中的提及次数，不是诊断'],['Confirm and add task','Sahkan dan tambah tugas','确认添加任务'],['When to seek help:','Bila perlu mendapatkan bantuan:','何时寻求帮助：'],['Read original source ↗','Baca sumber asal ↗','阅读原始来源 ↗'],['Save','Simpan','收藏'],['Helpful','Membantu','有帮助'],['Not helpful','Tidak membantu','不合适'],['Prepare appointment questions','Sediakan soalan janji temu','整理预约问题'],['No matching items found.','Tiada item sepadan.','没有找到匹配内容。'],['Saved items are private to your account.','Item disimpan adalah peribadi untuk akaun anda.','收藏仅对您的账号可见。'],['Feedback saved.','Maklum balas disimpan.','反馈已保存。'],['Saved to favorites.','Disimpan ke kegemaran.','已收藏。'],['Task added to your care circle.','Tugas ditambah ke kumpulan penjagaan anda.','任务已添加到护理圈。'],['Task was already added.','Tugas sudah ditambah.','任务已经添加。'],['Enter a question or request first.','Masukkan soalan atau permintaan dahulu.','请先输入问题或需求。'],['Select a care circle for this tool','Pilih kumpulan penjagaan untuk alat ini','此功能需要选择护理圈'],['Most recent recorded observations; not a clinical summary or diagnosis.','Pemerhatian terkini yang direkodkan; bukan diagnosis klinikal.','以下为近期记录，不是临床摘要或诊断。'],['Keyword matches from your question and selected records; not a diagnosis.','Padanan kata kunci daripada soalan dan rekod; bukan diagnosis.','根据问题和所选记录匹配的关键词，不构成诊断。'],['Counts reflect keyword mentions in at most 30 records, not symptom frequency or a clinical trend.','Kiraan berdasarkan kata kunci dalam sehingga 30 rekod, bukan trend klinikal.','计数只表示最多 30 条记录中关键词出现的次数，不代表症状频率或临床趋势。'],['Task draft only. Confirm to add it to the selected care circle.','Draf tugas sahaja. Sahkan untuk menambahnya.','这只是任务草稿，确认后才会添加到护理圈。'],['Select an institution to prepare appointment questions.','Pilih institusi untuk menyediakan soalan janji temu.','请选择机构以整理预约问题。']
);
for (const [en, ms, zh] of translations) dictionary[en] = {ms, zh};

translations.push(
  ['Navigation','Navigasi','导航'],
  ['Sidebar links','Pautan bar sisi','侧边栏链接'],
  ['YOUR CARE','PENJAGAAN ANDA','您的照护'],
  ['MANAGE','PENGURUSAN','管理'],
  ['Dark mode','Mod gelap','深色模式'],
  ['Toggle dark mode','Tukar mod gelap','切换深色模式'],
  ['Help & guidance','Bantuan dan panduan','帮助与指引'],
  ['Workspace navigation','Navigasi ruang kerja','工作区导航'],
  ['Collapse sidebar','Kecilkan bar sisi','收起侧边栏'],
  ['Expand sidebar','Kembangkan bar sisi','展开侧边栏'],
  ['Close navigation','Tutup navigasi','关闭导航'],
  ['Close sign-in','Tutup log masuk','关闭登录'],
  ['Account access','Akses akaun','账号入口'],
  ['Welcome back','Selamat kembali','欢迎回来'],
  ['A little more support starts here','Sokongan tambahan bermula di sini','从这里获得更多支持'],
  ['Sign in to your space for shared care.','Log masuk ke ruang penjagaan bersama anda.','登录您的协作照护空间。'],
  ['Create an account and bring your care team together.','Cipta akaun dan satukan pasukan penjagaan anda.','创建账号，让照护团队相聚。'],
  ['Continue with Google','Teruskan dengan Google','使用 Google 继续'],
  ['or continue with email','atau teruskan dengan e-mel','或使用邮箱继续'],
  ['Hide password','Sembunyikan kata laluan','隐藏密码'],
  ['Show password','Tunjukkan kata laluan','显示密码'],
  ['A LITTLE SUPPORT, EVERY DAY','SEDIKIT SOKONGAN, SETIAP HARI','每天多一点支持'],
  ['Care feels better,','Penjagaan lebih baik,','照护之路，'],
  ['together.','bersama.','携手同行。'],
  ['A calmer space to find guidance, share the little things, and care as a team.','Ruang yang tenang untuk mencari panduan, berkongsi perkara kecil dan menjaga bersama.','在安宁的空间中寻找指引，分享日常，携手照护。'],
  ['Your care circle.','Kumpulan penjagaan anda.','您的照护圈。'],
  ['One place to feel supported.','Satu tempat untuk rasa disokong.','一个让您感到被支持的地方。'],
  ['Social sign-in is currently unavailable. Please use email.','Log masuk sosial tidak tersedia buat masa ini. Sila gunakan e-mel.','第三方登录暂不可用，请使用邮箱。'],
  ['Sign-in has expired. Please try again.','Log masuk telah tamat tempoh. Sila cuba lagi.','登录已过期，请重试。'],
  ['This email already has an account. Please sign in with your existing method.','E-mel ini sudah mempunyai akaun. Sila log masuk menggunakan kaedah sedia ada.','此邮箱已有账号，请使用原有方式登录。'],
  ['Please verify your email with your sign-in provider first.','Sila sahkan e-mel anda dengan penyedia log masuk dahulu.','请先在登录服务商处验证您的邮箱。'],
  ['Sign-in was cancelled or could not be completed. Please try again.','Log masuk dibatalkan atau tidak dapat diselesaikan. Sila cuba lagi.','登录已取消或未能完成，请重试。']
);
for (const [en, ms, zh] of translations) dictionary[en] = {ms, zh};

translations.push(
 ['Forgot password?','Lupa kata laluan?','忘记密码？'],
 ['Forgot your password?','Lupa kata laluan anda?','忘记您的密码？'],
 ['Choose a new password','Pilih kata laluan baharu','设置新密码'],
 ['Enter your email and we will send you a reset link.','Masukkan e-mel anda dan kami akan menghantar pautan tetapan semula.','输入邮箱，我们将向您发送密码重置链接。'],
 ['Choose a strong password to keep your care space secure.','Pilih kata laluan yang kukuh untuk melindungi ruang penjagaan anda.','设置强密码，保护您的照护空间。'],
 ['New password','Kata laluan baharu','新密码'],
 ['Confirm new password','Sahkan kata laluan baharu','确认新密码'],
 ['Enter your new password again','Masukkan kata laluan baharu sekali lagi','再次输入新密码'],
 ['Send reset link','Hantar pautan tetapan semula','发送重置链接'],
 ['Reset password','Tetapkan semula kata laluan','重置密码'],
 ['Back to sign in','Kembali ke log masuk','返回登录'],
 ['Request a new link','Minta pautan baharu','获取新链接'],
 ['Passwords do not match.','Kata laluan tidak sepadan.','两次输入的密码不一致。'],
 ['or continue with Google','atau teruskan dengan Google','或使用 Google 继续'],
 ['If an email/password account exists for this address, you will receive a password reset link.','Jika akaun e-mel/kata laluan wujud untuk alamat ini, anda akan menerima pautan tetapan semula.','如果此邮箱已注册邮箱密码账号，您将收到密码重置链接。'],
 ['Your password has been reset. Please sign in with your new password.','Kata laluan telah ditetapkan semula. Sila log masuk menggunakan kata laluan baharu.','密码已重置，请使用新密码登录。'],
 ['This reset link is invalid or has expired. Request a new link.','Pautan ini tidak sah atau telah tamat tempoh. Minta pautan baharu.','此重置链接无效或已过期，请获取新链接。'],
 ['Password reset email is currently unavailable. Please try again later.','E-mel tetapan semula tidak tersedia buat masa ini. Sila cuba lagi kemudian.','密码重置邮件暂不可用，请稍后重试。'],
 ['Too many reset requests. Please try again later.','Terlalu banyak permintaan. Sila cuba lagi kemudian.','重置请求过多，请稍后重试。'],
 ['Search and filters','Carian dan penapis','搜索与筛选'],
 ['Expand panel','Kembangkan panel','展开面板'],
 ['Collapse panel','Kecilkan panel','收起面板'],
 ['Manage service institutions and care guides.','Urus institusi perkhidmatan dan panduan penjagaan.','管理服务机构和照护指南。'],
 ['Content management','Pengurusan kandungan','内容管理'],
 ['Service institutions','Institusi perkhidmatan','服务机构'],
 ['Care guide management','Pengurusan panduan penjagaan','照护指南管理'],
 ['Add institution','Tambah institusi','新增机构'],
 ['Edit institution','Sunting institusi','修改机构'],
 ['Institution added.','Institusi ditambah.','机构已新增。'],
 ['Institution updated.','Institusi dikemas kini.','机构已更新。'],
 ['Institution removed.','Institusi dialih keluar.','机构已删除。'],
 ['Edit care guide','Sunting panduan penjagaan','修改照护指南'],
 ['Care guide updated.','Panduan penjagaan dikemas kini.','照护指南已更新。'],
 ['Care guide removed.','Panduan penjagaan dialih keluar.','照护指南已删除。'],
 ['Search entries','Cari entri','搜索条目'],
 ['Edit','Sunting','修改'],
 ['Delete','Padam','删除'],
 ['Address','Alamat','地址'],
 ['Phone','Telefon','电话'],
 ['Remove this entry from the public site?','Alih keluar entri ini daripada laman awam?','要从公开网站删除这条内容吗？'],
 ['Publish a care method','Terbitkan kaedah penjagaan','发布护理方法'],
 ['Published methods are public and carry a pending clinical review label.','Kaedah yang diterbitkan boleh dilihat umum dan dilabel sebagai menunggu semakan klinikal.','发布的方法对访客公开，并标注为待临床审核。'],
 ['Source (optional)','Sumber (pilihan)','来源（选填）'],
 ['Publish care method','Terbitkan kaedah penjagaan','发布护理方法'],
 ['Care method published. It is visible in Care guides.','Kaedah penjagaan diterbitkan. Kaedah ini boleh dilihat dalam Panduan penjagaan.','护理方法已发布，可在护理指南中查看。'],
 ['Published care methods','Kaedah penjagaan yang diterbitkan','已发布的护理方法'],
 ['Clinical review pending.','Menunggu semakan klinikal.','待临床审核。'],
 ['Source','Sumber','来源'],
 ['Ask about this method','Tanya tentang kaedah ini','向助手询问此方法']
);
for (const [en, ms, zh] of translations) dictionary[en] = {ms, zh};

const productionUiTranslations = [
  ['Community listing', 'Senarai komuniti', '社区机构'],
  ['Verified partner', 'Rakan disahkan', '认证合作机构'],
  ['Directory listing', 'Senarai direktori', '目录机构'],
  ['Directory', 'Direktori', '目录'],
  ['available services', 'perkhidmatan tersedia', '项可用服务'],
  ['Dementia Care & Family Coordination', 'Penjagaan Demensia & Koordinasi Keluarga', '失智症照护与家庭协作平台'],
  ['Care support guidance:', 'Panduan sokongan penjagaan:', '照护支持说明：'],
  ['CareBridge provides educational caregiving guidance and service discovery, not clinical diagnosis, prescriptions, or emergency medical response. In urgent situations, contact MERS 999.', 'CareBridge menyediakan panduan pendidikan penjagaan dan carian perkhidmatan, bukan diagnosis klinikal, preskripsi atau tindak balas kecemasan. Dalam kecemasan, hubungi MERS 999.', 'CareBridge 提供照护知识指引与服务检索，不构成临床诊断、处方或急诊医疗响应。如遇紧急情况，请立即拨打 MERS 999。'],
  ['Recommended guides and care services', 'Panduan dan perkhidmatan penjagaan yang disyorkan', '推荐照护指南与服务机构'],
  ['No care services matched these filters.', 'Tiada perkhidmatan penjagaan sepadan dengan penapis ini.', '没有符合筛选条件的照护服务。'],
  ['Educational caregiving library · Consult a qualified healthcare professional for clinical decisions.', 'Pustaka pendidikan penjagaan · Rujuk profesional kesihatan bertauliah untuk keputusan klinikal.', '照护知识资料库 · 临床医疗决策请咨询专业医护人员。'],
  ['Educational reference · For informational guidance only.', 'Rujukan pendidikan · Untuk panduan maklumat sahaja.', '照护参考资料 · 仅供日常信息指引。'],
  ['Care guidance only: this assistant helps you explore care options and organise tasks, and does not provide clinical diagnosis or book appointments.', 'Panduan penjagaan sahaja: pembantu ini membantu anda meneroka pilihan penjagaan dan mengurus tugas, serta tidak memberikan diagnosis klinikal atau menempah janji temu.', '仅供照护指引：本助手协助您查找照护方案与整理任务，不提供临床诊断或代预约服务。'],
  ['Confirm current operating hours, fees, and care suitability directly with each service provider.', 'Sahkan waktu operasi semasa, yuran dan kesesuaian penjagaan terus dengan setiap penyedia perkhidmatan.', '请直接与各服务机构确认当前营业时间、费用明细及照护适配性。'],
  ['Confirm current availability, fees, and care suitability directly with each provider.', 'Sila sahkan kekosongan, yuran dan kesesuaian penjagaan terus dengan penyedia perkhidmatan.', '请直接与各服务机构确认最新空位、费用及照护适配性。'],
  ['Please confirm current operating hours, availability, and care suitability directly with the service provider.', 'Sila sahkan waktu operasi, kekosongan dan kesesuaian penjagaan terus dengan penyedia perkhidmatan.', '联系机构前，请直接向服务提供方确认最新营业时间、空位与照护适配情况。'],
  ['Shared observations are encrypted at rest for authorized circle members. Use this workspace for family coordination alongside professional clinical care.', 'Pemerhatian bersama disulitkan untuk ahli kumpulan yang dibenarkan. Gunakan ruang kerja ini untuk koordinasi keluarga bersama penjagaan klinikal profesional.', '共享照护记录经静态加密保护，仅授权护理圈成员可见。请配合专业临床医疗使用本协作空间。'],
  ['Daily care logs support family coordination with tamper-evident SHA-256 integrity and AES-256-GCM encryption, and do not replace formal hospital medical records.', 'Log penjagaan harian menyokong koordinasi keluarga dengan integriti SHA-256 dan penyulitan AES-256-GCM, serta tidak menggantikan rekod perubatan rasmi hospital.', '每日护理日志采用 AES-256-GCM 加密与 SHA-256 防篡改校验，用于家庭协作，不替代医院正式病历。'],
  ['Protected with AES-256-GCM encrypted care records and PDPA privacy safeguards.', 'Dilindungi dengan penyulitan rekod penjagaan AES-256-GCM dan perlindungan privasi PDPA.', '采用 AES-256-GCM 照护记录加密与马来西亚 PDPA 隐私保护机制。'],
  ['Vitals (optional)', 'Tanda vital (pilihan)', '生命体征（选填）'],
  ['Appetite, meals, and fluid intake...', 'Selera makan, hidangan dan pengambilan air...', '食欲、三餐与饮水情况…'],
  ['e.g. BP 120/78 mmHg, Temp 36.6°C', 'cth. Tekanan darah 120/78 mmHg, Suhu 36.6°C', '例如：血压 120/78 mmHg，体温 36.6°C'],
  ['Daily patterns, comfort cues, or triggers...', 'Corak harian, petunjuk keselesaan atau pencetus...', '日常状态规律、安抚方式或诱因…'],
  ['Anything your care team should know for the next shift...', 'Perkara yang perlu diketahui pasukan penjagaan untuk giliran seterusnya...', '下一班照护成员需要留意的事项…'],
  ['Preparation only; no appointment has been booked automatically.', 'Untuk persediaan sahaja; tiada janji temu ditempah secara automatik.', '仅整理预约准备问题，系统不会自动代预约。'],
  ['Educational guidance only: no clinical diagnosis. Please verify service details independently.', 'Panduan pendidikan sahaja: tiada diagnosis klinikal. Sila sahkan butiran perkhidmatan secara bebas.', '仅供照护知识参考，不构成临床诊断。请独立核实机构详情。'],
  ['Privacy & security', 'Privasi & keselamatan', '隐私与安全'],
  ['Just exploring? Try a demo account', 'Sekadar meneroka? Cuba akaun demo', '先体验一下？试用演示账号'],
  ['Caregiver demo', 'Demo penjaga', '护理者演示'],
  ['Admin demo', 'Demo pentadbir', '管理员演示'],
  ['Sleep care family demo', 'Demo keluarga penjagaan tidur', '睡眠护理家属演示'],
  ['Bathing care family demo', 'Demo keluarga penjagaan mandi', '洗澡护理家属演示'],
  ['Repetition care family demo', 'Demo keluarga soalan berulang', '反复提问家属演示']
];
for (const [en, ms, zh] of productionUiTranslations) dictionary[en] = {ms, zh};

const homeTranslations = [
    ['Good morning', 'Selamat pagi', '早上好'],
    ['Good afternoon', 'Selamat petang', '下午好'],
    ['Good evening', 'Selamat malam', '晚上好'],
    ['Nothing is overdue. What would you like to do today?', 'Tiada tugas tertunggak. Apa yang anda ingin lakukan hari ini?', '没有逾期任务。今天想做些什么？'],
    ['Start there, or pick something below.', 'Mulakan di situ, atau pilih di bawah.', '可以先处理这些，或从下方选择。'],
    ['Ask the care assistant', 'Tanya pembantu penjagaan', '询问照护助手'],
    ['Review tasks', 'Semak tugas', '查看任务'],
    ['Your care at a glance', 'Ringkasan penjagaan anda', '照护概览'],
    ['Care circles', 'Kumpulan penjagaan', '照护圈'],
    ['Open tasks', 'Tugas belum selesai', '未完成任务'],
    ['Care guides', 'Panduan penjagaan', '照护指南'],
    ['Support services', 'Perkhidmatan sokongan', '支持服务'],
    ['No care logs yet', 'Belum ada log penjagaan', '暂无照护记录'],
    ['Create your first circle', 'Cipta kumpulan pertama anda', '创建第一个照护圈'],
    ['None overdue', 'Tiada yang tertunggak', '没有逾期'],
    ['All caught up', 'Semua selesai', '全部完成'],
    ['Read by topic, with sources', 'Baca mengikut topik, dengan sumber', '按主题阅读，附来源'],
    ['Search by city and need', 'Cari mengikut bandar dan keperluan', '按城市和需求搜索'],
    ['Start a task', 'Mulakan tugasan', '开始一项任务'],
    ['Get answers from trusted care guides, in plain words.', 'Dapatkan jawapan daripada panduan penjagaan yang dipercayai, dalam bahasa mudah.', '用简单易懂的语言，从可信的照护指南获取解答。'],
    ['Record today\u2019s care', 'Rekod penjagaan hari ini', '记录今天的照护'],
    ['Note mood, meals, sleep and changes for your circle.', 'Catat emosi, makanan, tidur dan perubahan untuk kumpulan anda.', '为照护圈记录情绪、饮食、睡眠和变化。'],
    ['Create a care circle', 'Cipta kumpulan penjagaan', '创建照护圈'],
    ['Invite family to share tasks and daily notes.', 'Jemput keluarga berkongsi tugas dan catatan harian.', '邀请家人分担任务、共享日常记录。'],
    ['Find support near you', 'Cari sokongan berhampiran', '查找附近的支持'],
    ['Day care, home care and community services.', 'Penjagaan harian, penjagaan di rumah dan perkhidmatan komuniti.', '日间照护、居家照护和社区服务。'],
    ['Plan with the care navigator', 'Rancang dengan panduan navigasi', '使用照护导航规划'],
    ['Guides and services for a care stage and need.', 'Panduan dan perkhidmatan mengikut tahap dan keperluan.', '按照护阶段和需求推荐指南与服务。'],
    ['Continue a conversation', 'Sambung perbualan', '继续对话'],
    ['All chats', 'Semua perbualan', '全部对话'],
    ['Your saved chats will appear here, so you can pick up where you left off.', 'Perbualan yang disimpan akan dipaparkan di sini supaya anda boleh menyambungnya.', '已保存的对话会显示在这里，方便你继续。'],
    ['Start a chat', 'Mulakan perbualan', '开始对话'],
    ['Suggested reading', 'Bacaan dicadangkan', '推荐阅读'],
    ['All care guides', 'Semua panduan penjagaan', '全部照护指南'],
    ['Coming up', 'Akan datang', '即将到来'],
    ['Schedule', 'Jadual', '日程'],
    ['No open tasks. Add one when something needs doing.', 'Tiada tugas. Tambah apabila ada perkara perlu dilakukan.', '暂无任务。需要时可添加。'],
    ['Tasks you share with family will appear here.', 'Tugas yang dikongsi dengan keluarga akan dipaparkan di sini.', '与家人共享的任务会显示在这里。'],
    ['Add a task', 'Tambah tugas', '添加任务'],
    ['Your care circles', 'Kumpulan penjagaan anda', '你的照护圈'],
    ['Gentle reminder', 'Peringatan lembut', '温馨提醒'],
    ['Guides on caregiver support', 'Panduan sokongan penjaga', '照护者支持指南'],
    ['In an emergency, call MERS 999.', 'Dalam kecemasan, hubungi MERS 999.', '紧急情况请拨打 MERS 999。'],
    ['Clinical review', 'Semakan klinikal', '临床审核'],
    ['Not yet checked by a clinician', 'Belum disemak oleh pakar klinikal', '尚未经临床人员审核'],
    ['Checked by a clinician', 'Disemak oleh pakar klinikal', '已经临床人员审核'],
];
for (const [en, ms, zh] of homeTranslations) dictionary[en] = {ms, zh};

const researchTranslations = [
    ['What the research says', 'Apa kata penyelidikan', '研究结论'],
    ['What the authors concluded', 'Kesimpulan penulis', '作者的结论'],
    ['Read the full abstract', 'Baca abstrak penuh', '阅读完整摘要'],
    ['Read the full paper', 'Baca kertas penuh', '阅读论文全文'],
    ['Highlights', 'Sorotan', '要点'],
    ['Abstract', 'Abstrak', '摘要'],
    ['Loading the research\u2026', 'Memuatkan penyelidikan\u2026', '正在加载研究\u2026'],
];
for (const [en, ms, zh] of researchTranslations) dictionary[en] = {ms, zh};

const adminConsoleTranslations = [
    ['Manage', 'Urus', '管理'],
    ['Questions', 'Soalan', '问题'],
    ['Service listings', 'Senarai perkhidmatan', '服务列表'],
    ['Security', 'Keselamatan', '安全'],
    ['Public site preview', 'Pratonton laman awam', '公开网站预览'],
    ['Account', 'Akaun', '账户'],
    ['Sign-in security', 'Keselamatan log masuk', '登录安全'],
    ['Platform administrator', 'Pentadbir platform', '平台管理员'],
    ['Unanswered questions', 'Soalan tidak terjawab', '未解答的问题'],
    ['Questions to review', 'Soalan untuk disemak', '待审阅的问题'],
    ['Most asked, not yet answered', 'Paling kerap ditanya, belum dijawab', '最常被问、尚未解答'],
    ['Guides published by admins', 'Panduan diterbitkan oleh pentadbir', '管理员发布的指南'],
    ['To review', 'Untuk disemak', '待审阅'],
    ['Guide planned', 'Panduan dirancang', '已计划指南'],
    ['Answered', 'Dijawab', '已解答'],
    ['Dismissed', 'Ditolak', '已忽略'],
    ['Write a guide', 'Tulis panduan', '撰写指南'],
    ['Link a guide', 'Pautkan panduan', '关联指南'],
    ['Plan a guide', 'Rancang panduan', '计划指南'],
    ['Dismiss', 'Tolak', '忽略'],
    ['Reopen', 'Buka semula', '重新打开'],
    ['New guide', 'Panduan baharu', '新指南'],
    ['Edit guide', 'Sunting panduan', '编辑指南'],
    ['Upload a file', 'Muat naik fail', '上传文件'],
    ['Fill from a file', 'Isi daripada fail', '从文件填写'],
    ['Publish guide', 'Terbitkan panduan', '发布指南'],
    ['Record check', 'Rekod semakan', '记录审核'],
    ['Clear check', 'Padam semakan', '清除审核'],
    ['Remove', 'Buang', '移除'],
    ['View', 'Lihat', '查看'],
    ['Published', 'Diterbitkan', '已发布'],
    ['Tutorial library', 'Perpustakaan tutorial', '教程库'],
    ['Checked', 'Disemak', '已审核'],
    ['Not yet checked', 'Belum disemak', '尚未审核'],
    ['Guide text', 'Teks panduan', '指南正文'],
    ['Security and audit', 'Keselamatan dan audit', '安全与审计'],
    ['Open security alerts', 'Amaran keselamatan terbuka', '未处理的安全警报'],
    ['Back to the console', 'Kembali ke konsol', '返回控制台'],
    ['Public preview: this is what visitors and caregivers see.', 'Pratonton awam: inilah yang dilihat oleh pelawat dan penjaga.', '公开预览：这是访客和照护者看到的内容。'],
    ['Administrators cannot view, join or change families\u2019 care circles, care logs or chats.', 'Pentadbir tidak boleh melihat, menyertai atau mengubah kumpulan penjagaan, log penjagaan atau perbualan keluarga.', '管理员无法查看、加入或更改家庭的照护圈、照护记录或对话。'],
];
for (const [en, ms, zh] of adminConsoleTranslations) dictionary[en] = {ms, zh};

const adminConsoleTranslationsV2 = [
    ['To review', 'Untuk disemak', '待审阅'],
    ['Done', 'Selesai', '已完成'],
    ['Removed', 'Dibuang', '已移除'],
    ['All', 'Semua', '全部'],
    ['Question', 'Soalan', '问题'],
    ['Asked', 'Ditanya', '提问次数'],
    ['Status', 'Status', '状态'],
    ['Remark', 'Catatan', '备注'],
    ['Save remark', 'Simpan catatan', '保存备注'],
    ['Undo', 'Batal', '撤销'],
    ['Services', 'Perkhidmatan', '服务'],
    ['More', 'Lagi', '更多'],
    ['Administrators', 'Pentadbir', '管理员'],
    ['Add an administrator', 'Tambah pentadbir', '添加管理员'],
    ['Create administrator', 'Cipta pentadbir', '创建管理员'],
    ['Full name', 'Nama penuh', '全名'],
    ['First password', 'Kata laluan pertama', '初始密码'],
    ['Security alerts', 'Amaran keselamatan', '安全警报'],
    ['Activity log', 'Log aktiviti', '活动记录'],
    ['When', 'Bila', '时间'],
    ['Who', 'Siapa', '执行者'],
    ['What happened', 'Apa yang berlaku', '发生了什么'],
    ['Result', 'Keputusan', '结果'],
    ['All activity', 'Semua aktiviti', '全部活动'],
    ['Admin changes', 'Perubahan pentadbir', '管理员更改'],
    ['Sign-ins', 'Log masuk', '登录'],
    ['Account security', 'Keselamatan akaun', '账户安全'],
    ['Assistant safety', 'Keselamatan pembantu', '助手安全'],
    ['Privacy requests', 'Permintaan privasi', '隐私请求'],
    ['Refused access', 'Akses ditolak', '被拒绝的访问'],
    ['Audit trail', 'Jejak audit', '审计记录'],
    ['Open alerts', 'Amaran terbuka', '未处理警报'],
    ['Failed sign-ins', 'Log masuk gagal', '登录失败'],
    ['Mark as seen', 'Tanda sudah dilihat', '标记为已查看'],
    ['Resolve', 'Selesaikan', '解决'],
    ['Guide details', 'Butiran panduan', '指南详情'],
    ['Reader preview', 'Pratonton pembaca', '读者预览'],
    ['Clinical check', 'Semakan klinikal', '临床审核'],
    ['Record a check', 'Rekod semakan', '记录审核'],
    ['Clear the check', 'Padam semakan', '清除审核'],
    ['Remove this guide', 'Buang panduan ini', '移除此指南'],
    ['Remove guide', 'Buang panduan', '移除指南'],
    ['All care guides', 'Semua panduan penjagaan', '全部照护指南'],
    ['Edit care guide', 'Sunting panduan penjagaan', '编辑照护指南'],
    ['New care guide', 'Panduan penjagaan baharu', '新照护指南'],
    ['Save changes', 'Simpan perubahan', '保存更改'],
    ['Source link', 'Pautan sumber', '来源链接'],
    ['Edit', 'Sunting', '编辑'],
    ['Most asked, still to review', 'Paling kerap ditanya, belum disemak', '最常被问、尚待审阅'],
    ['Recent admin changes', 'Perubahan pentadbir terkini', '最近的管理员更改'],
    ['Questions to review', 'Soalan untuk disemak', '待审阅的问题'],
];
for (const [en, ms, zh] of adminConsoleTranslationsV2) dictionary[en] = {ms, zh};

const adminConsoleTranslationsV3 = [
    ['Settings', 'Tetapan', '设置'],
    ['Preview', 'Pratonton', '预览'],
    ['Preview caregiver site', 'Pratonton laman penjaga', '预览照护者网站'],
    ['Question deleted.', 'Soalan dipadam.', '问题已删除。'],
    ['Delete this question for good? It is removed from the database and cannot be brought back.', 'Padam soalan ini secara kekal? Ia dibuang daripada pangkalan data dan tidak boleh dikembalikan.', '要永久删除此问题吗？它将从数据库中移除，无法恢复。'],
    ['They are removed from the database and cannot be brought back.', 'Ia dibuang daripada pangkalan data dan tidak boleh dikembalikan.', '它们将从数据库中移除，无法恢复。'],
    ['Removed questions stay here until you delete them.', 'Soalan yang dibuang kekal di sini sehingga anda memadamnya.', '已移除的问题会保留在这里，直到你删除它们。'],
    ['This is the site as caregivers and visitors see it. Private pages, such as care circles and logs, stay hidden from administrators.', 'Inilah laman seperti yang dilihat oleh penjaga dan pelawat. Halaman peribadi, seperti bulatan penjagaan dan log, tersembunyi daripada pentadbir.', '这是照护者和访客看到的网站。照护圈和记录等私人页面不会向管理员显示。'],
];
for (const [en, ms, zh] of adminConsoleTranslationsV3) dictionary[en] = {ms, zh};

const adminConsoleTranslationsV4 = [
    ['You are signed in as the demo caregiver account. Its care circle, logs and tasks are made up, so try anything here.', 'Anda log masuk sebagai akaun penjaga demo. Bulatan penjagaan, log dan tugasnya adalah rekaan, jadi cubalah apa sahaja di sini.', '你正以演示照护者账户登录。它的照护圈、记录和任务都是虚构的，可以随意尝试。'],
    ['Your admin session has ended. Please sign in again.', 'Sesi pentadbir anda telah tamat. Sila log masuk semula.', '你的管理员会话已结束，请重新登录。'],
];
for (const [en, ms, zh] of adminConsoleTranslationsV4) dictionary[en] = {ms, zh};
