const translations = [
['Overview','Ringkasan','概览'],['Find Support','Cari Sokongan','查找支持'],['Care Navigator','Panduan Penjagaan','护理导航'],['Knowledge Assistant','Pembantu Pengetahuan','知识助手'],['Care Circles','Kumpulan Penjagaan','护理圈'],['Daily Care Logs','Log Penjagaan Harian','每日护理日志'],['Admin Console','Konsol Pentadbir','管理员控制台'],
['DEMENTIA CARE SUPPORT','SOKONGAN PENJAGAAN DEMENSIA','失智症护理支持'],['WORKSPACE','RUANG KERJA','工作区'],['DEMO ENVIRONMENT','PERSEKITARAN DEMO','演示环境'],['Administrator','Pentadbir','管理员'],['Caregiver','Penjaga','护理者'],['Sign in','Log masuk','登录'],['Sign out','Log keluar','退出登录'],['Register','Daftar','注册'],['Create account','Cipta akaun','创建账号'],['Please wait...','Sila tunggu...','请稍候…'],['YOUR CARE COMPANION','TEMAN PENJAGAAN ANDA','您的护理伙伴'],['Better care begins with better support.','Penjagaan lebih baik bermula dengan sokongan yang lebih baik.','更好的护理始于更好的支持。'],['One place for reliable navigation, caregiving knowledge, and shared daily care.','Satu tempat untuk panduan, pengetahuan penjagaan dan penjagaan harian bersama.','在这里获取护理导航、知识和日常协作支持。'],['CARE WITH CONFIDENCE','PENJAGAAN DENGAN YAKIN','安心护理'],['Every small act of care','Setiap tindakan kecil','每一份细心照料'],['makes a difference.','membawa perubahan.','都能带来改变。'],['Explore support services, find practical information, and stay connected with your care team — all in one place.','Terokai perkhidmatan sokongan, dapatkan maklumat praktikal dan kekal berhubung dengan pasukan penjagaan anda.','查找支持服务和实用信息，与护理团队保持联系。'],['Explore resources','Terokai sumber','浏览资源'],['Find guided support','Cari panduan sokongan','获取护理指引'],['Support resources','Sumber sokongan','支持资源'],['Knowledge guides','Panduan pengetahuan','知识指南'],['Your care circles','Kumpulan penjagaan anda','您的护理圈'],['Tasks completed','Tugas selesai','已完成任务'],['How can we help today?','Bagaimana kami boleh membantu hari ini?','今天需要什么帮助？'],['Choose a starting point for your next step.','Pilih titik permulaan untuk langkah seterusnya.','选择一个入口，开始下一步。'],['Find nearby support','Cari sokongan berdekatan','查找附近支持'],['Browse care services and community resources by location and needs.','Semak perkhidmatan dan sumber komuniti mengikut lokasi dan keperluan.','按地点和需求浏览护理服务与社区资源。'],['Explore directory','Terokai direktori','浏览目录'],['Navigate care needs','Panduan keperluan penjagaan','了解护理需求'],['Explore resources by care stage and the kind of help you need.','Terokai sumber mengikut tahap penjagaan dan bantuan yang diperlukan.','根据护理阶段和需求查找资源。'],['Get started','Mula','开始'],['Ask the knowledge base','Tanya pangkalan pengetahuan','咨询知识库'],['Find document-based information on common caregiving questions.','Cari maklumat berasaskan dokumen tentang soalan penjagaan.','从文档中查找常见护理问题的信息。'],['Ask a question','Tanya soalan','提出问题'],['Featured support resources','Sumber sokongan pilihan','精选支持资源'],['View all','Lihat semua','查看全部'],['Care plan at a glance','Ringkasan pelan penjagaan','护理计划概览'],['Open Care Circles','Buka Kumpulan Penjagaan','打开护理圈'],['Set up a circle','Cipta kumpulan','创建护理圈'],['GENTLE REMINDER','PERINGATAN MESRA','温馨提醒'],['Care for yourself, too.','Jaga diri anda juga.','也请照顾好自己。'],['Read care guides','Baca panduan penjagaan','阅读护理指南'],['RESOURCE DIRECTORY','DIREKTORI SUMBER','资源目录'],['Find the right support','Cari sokongan yang sesuai','查找合适的支持'],['Explore facilities, community services, and support options by need and location.','Terokai kemudahan dan perkhidmatan komuniti mengikut keperluan dan lokasi.','按需求和地点查找机构、社区服务和支持。'],['Search services, locations, care types...','Cari perkhidmatan, lokasi, jenis penjagaan...','搜索服务、地点或护理类型…'],['LOCATION','LOKASI','地点'],['SUPPORT TYPE','JENIS SOKONGAN','支持类型'],['CARE STAGE','TAHAP PENJAGAAN','护理阶段'],['All locations','Semua lokasi','所有地点'],['All types','Semua jenis','所有类型'],['All stages','Semua tahap','所有阶段'],['Clear filters','Kosongkan penapis','清除筛选'],['Available resources','Sumber tersedia','可用资源'],['No matching resources','Tiada sumber yang sepadan','没有匹配的资源'],['Try changing the city, support type, or search terms.','Cuba ubah bandar, jenis sokongan atau kata carian.','请尝试更改城市、支持类型或搜索词。'],['View details','Lihat butiran','查看详情'],['Sample listing','Senarai contoh','示例资源'],['Pending verification','Menunggu pengesahan','待验证'],['Verified','Disahkan','已验证'],['Mild','Ringan','轻度'],['Moderate','Sederhana','中度'],['Severe','Teruk','重度'],['Clinic','Klinik','诊所'],['Day Care','Penjagaan Siang','日间护理'],['Community Support','Sokongan Komuniti','社区支持'],['Home Care','Penjagaan di Rumah','居家护理'],['Respite Care','Penjagaan Sementara','喘息护理'],['General support','Sokongan umum','一般支持'],['Finding services','Mencari perkhidmatan','查找服务'],['Daily care','Penjagaan harian','日常护理'],['Safety at home','Keselamatan di rumah','居家安全'],['Caregiver wellbeing','Kesejahteraan penjaga','护理者身心健康'],
['PERSONALIZED DISCOVERY','PENEROKAAN DIPERIBADIKAN','个性化探索'],['Care needs navigator','Panduan keperluan penjagaan','护理需求导航'],['Choose a care stage and support need to explore relevant resources and guides.','Pilih tahap penjagaan dan keperluan untuk mencari sumber dan panduan.','选择护理阶段和支持需求，查找相关资源与指南。'],['Care stage','Tahap penjagaan','护理阶段'],['What stage has a clinician identified?','Apakah tahap yang dikenal pasti oleh doktor?','临床医生评估的护理阶段是什么？'],['Use an existing clinical assessment. The website cannot determine a dementia stage.','Gunakan penilaian klinikal sedia ada. Laman ini tidak dapat menentukan tahap demensia.','请使用已有的临床评估结果；本网站无法判断失智症阶段。'],['Early-stage support','Sokongan peringkat awal','早期支持'],['Increasing daily assistance','Bantuan harian yang bertambah','需要更多日常协助'],['High-support care needs','Keperluan penjagaan intensif','需要较高程度的护理支持'],['Your priorities','Keutamaan anda','您的首要需求'],['What kind of support would help?','Apakah jenis sokongan yang diperlukan?','您需要哪类支持？'],['Find recommended resources','Cari sumber yang disyorkan','查找推荐资源'],['Finding support...','Mencari sokongan...','正在查找支持…'],['Your support pathway','Laluan sokongan anda','您的支持路径'],['Suggested reading and sample listings','Bacaan cadangan dan senarai contoh','推荐阅读与示例资源'],['Relevant care guides','Panduan penjagaan berkaitan','相关护理指南'],['Possible resources','Sumber yang mungkin sesuai','可能适合的资源'],['No documents for this selection.','Tiada dokumen untuk pilihan ini.','此选项暂无文档。'],['No sample listings matched these filters.','Tiada senarai contoh yang sepadan.','没有符合筛选条件的示例资源。'],['This is guided browsing, not diagnosis, clinical staging or emergency triage. Care stages are based on professional evaluation.','Ini ialah panduan carian, bukan diagnosis, penentuan tahap klinikal atau triage kecemasan. Tahap penjagaan berdasarkan penilaian profesional.','此功能仅提供浏览指引，不用于诊断、临床分期或急诊分诊。护理阶段应由专业人员评估。'],
['CAREGIVING KNOWLEDGE','PENGETAHUAN PENJAGAAN','护理知识'],['Knowledge assistant','Pembantu pengetahuan','知识助手'],['Ask a question and explore source-linked information from the caregiving document library.','Tanya soalan dan terokai maklumat bersumber daripada perpustakaan penjagaan.','提问并浏览护理文档库中的来源信息。'],['Knowledge library','Perpustakaan pengetahuan','知识库'],['Start with practical caregiving topics.','Mulakan dengan topik penjagaan praktikal.','从实用的护理主题开始。'],['Starter library contains demonstration documents that have not received clinical review.','Perpustakaan ini mengandungi dokumen demonstrasi yang belum disemak secara klinikal.','初始知识库包含未经临床审核的演示文档。'],['CareBridge Knowledge Assistant','Pembantu Pengetahuan CareBridge','CareBridge 知识助手'],['Document-grounded answers','Jawapan berasaskan dokumen','基于文档的回答'],['RETRIEVED SOURCES','SUMBER YANG DICARI','检索来源'],['Ask a caregiving question...','Tanya soalan tentang penjagaan...','输入护理相关问题…'],['Send','Hantar','发送'],['Information only · No diagnosis or prescriptions · Seek professional help for urgent concerns','Maklumat sahaja · Bukan diagnosis atau preskripsi · Dapatkan bantuan profesional untuk perkara mendesak','仅供参考 · 不提供诊断或处方 · 紧急情况请寻求专业帮助'],
['SHARED CARE','PENJAGAAN BERSAMA','共同护理'],['Coordinate care, divide responsibilities and stay connected with people you trust.','Selaras penjagaan, bahagikan tanggungjawab dan kekal berhubung dengan orang yang dipercayai.','协调护理、分配责任，并与信任的人保持联系。'],['Your care circle, your team','Kumpulan dan pasukan penjagaan anda','您的护理圈与团队'],['Your care teams','Pasukan penjagaan anda','您的护理团队'],['Only invited registered members can access a circle.','Hanya ahli berdaftar yang dijemput boleh mengakses kumpulan.','只有受邀的注册成员可以访问护理圈。'],['Shared tasks','Tugas bersama','共享任务'],['Keep track of the next care activities.','Jejaki aktiviti penjagaan seterusnya.','跟踪接下来的护理事项。'],['Add','Tambah','添加'],['No due date','Tiada tarikh akhir','无截止日期'],['No tasks yet','Belum ada tugas','暂无任务'],['Create your first shared care task above.','Cipta tugas penjagaan pertama anda di atas.','在上方创建第一个共享护理任务。'],['Create a care circle','Cipta kumpulan penjagaan','创建护理圈'],['Create a circle','Cipta kumpulan','创建护理圈'],['Circle name','Nama kumpulan','护理圈名称'],['Care recipient (nickname only)','Penerima penjagaan (nama panggilan sahaja)','护理对象（仅填昵称）'],['Optional nickname','Nama panggilan pilihan','可选昵称'],['Clinician-assessed stage','Tahap dinilai oleh doktor','临床评估阶段'],['Not specified','Tidak dinyatakan','未指定'],['Create Care Circle','Cipta Kumpulan Penjagaan','创建护理圈'],['Invite registered member','Jemput ahli berdaftar','邀请注册成员'],['Add an existing account by email.','Tambah akaun sedia ada melalui e-mel.','通过邮箱添加已有账号。'],['Member email','E-mel ahli','成员邮箱'],['Add member','Tambah ahli','添加成员'],['DAILY CARE TRACKING','PEMANTAUAN PENJAGAAN HARIAN','日常护理记录'],['Daily care logs','Log penjagaan harian','每日护理日志'],['Record day-to-day observations and share a clear, organized update with your care circle.','Catat pemerhatian harian dan kongsikan dengan kumpulan penjagaan anda.','记录日常观察并与护理圈分享。'],['Keep daily care notes together','Simpan nota penjagaan harian bersama','集中管理每日护理记录'],['New daily entry','Catatan harian baharu','新增每日记录'],['Date','Tarikh','日期'],['General mood','Suasana hati','总体情绪'],['Calm','Tenang','平静'],['Content','Puas','愉快'],['Restless','Gelisah','焦躁'],['Tired','Letih','疲倦'],['Uncertain','Tidak pasti','不确定'],['Other','Lain-lain','其他'],['Meals & hydration','Makanan dan minuman','饮食与饮水'],['Vitals (optional, non-sensitive demo values)','Tanda vital (pilihan, nilai demo sahaja)','生命体征（可选，仅填演示数据）'],['Behaviour observations','Pemerhatian tingkah laku','行为观察'],['Daily activities','Aktiviti harian','日常活动'],['Additional notes','Nota tambahan','补充备注'],['Save care log','Simpan log penjagaan','保存护理日志'],['Previous entries','Catatan terdahulu','历史记录'],['No entries yet','Belum ada catatan','暂无记录'],['No care circle selected','Tiada kumpulan penjagaan dipilih','未选择护理圈'],
['PLATFORM MANAGEMENT','PENGURUSAN PLATFORM','平台管理'],['Admin console','Konsol pentadbir','管理员控制台'],['Maintain the support directory, review pending listings and add knowledge documents.','Urus direktori sokongan, semak senarai dan tambah dokumen pengetahuan.','维护支持资源目录、审核条目并添加知识文档。'],['Users','Pengguna','用户'],['Resources','Sumber','资源'],['Knowledge docs','Dokumen pengetahuan','知识文档'],['Add support resource','Tambah sumber sokongan','添加支持资源'],['New entries start as unverified.','Entri baharu bermula sebagai belum disahkan.','新条目默认为未验证。'],['Resource name','Nama sumber','资源名称'],['City','Bandar','城市'],['Resource type','Jenis sumber','资源类型'],['Description','Penerangan','描述'],['Add resource','Tambah sumber','添加资源'],['Review resources','Semak sumber','审核资源'],['Mark verified','Tandakan disahkan','标记为已验证'],['Unverify','Batalkan pengesahan','取消验证'],['Pending','Menunggu','待审核'],['Sample','Contoh','示例'],['Add a knowledge document','Tambah dokumen pengetahuan','添加知识文档'],['Document title','Tajuk dokumen','文档标题'],['Topic','Topik','主题'],['Content','Kandungan','内容'],['Add document','Tambah dokumen','添加文档'],['General','Umum','一般'],['Communication','Komunikasi','沟通'],['Safety','Keselamatan','安全'],['Sleep','Tidur','睡眠'],['Support','Sokongan','支持'],['Planning','Perancangan','规划'],
['Welcome to CareBridge','Selamat datang ke CareBridge','欢迎使用 CareBridge'],['Create your account','Cipta akaun anda','创建账号'],['Keep your care team organized and supported.','Pastikan pasukan penjagaan anda teratur dan disokong.','让您的护理团队保持有序与联系。'],['Full name','Nama penuh','姓名'],['Your name','Nama anda','您的姓名'],['Email address','Alamat e-mel','电子邮箱'],['Password','Kata laluan','密码'],['At least 8 characters','Sekurang-kurangnya 8 aksara','至少 8 个字符'],['Enter password','Masukkan kata laluan','输入密码'],['OR EXPLORE AS DEMO','ATAU CUBA DEMO','或体验演示'],['Caregiver demo','Demo penjaga','护理者演示'],['Admin demo','Demo pentadbir','管理员演示'],['For Capstone demonstration only. Do not upload real patient data.','Untuk demonstrasi Capstone sahaja. Jangan masukkan data pesakit sebenar.','仅用于毕业项目演示，请勿上传真实患者数据。'],['Close details','Tutup butiran','关闭详情'],['Fictional sample listing','Senarai contoh rekaan','虚构示例条目'],['Admin verified','Disahkan pentadbir','管理员已验证'],['Verification pending','Menunggu pengesahan','等待验证'],['Address not provided','Alamat tidak diberikan','未提供地址'],['Source not supplied','Sumber tidak diberikan','未提供来源'],['Sign in to continue','Log masuk untuk meneruskan','登录后继续'],['Administrator access required','Akses pentadbir diperlukan','需要管理员权限'],['Create a free account or sign in to manage your shared care information. Your data is private to circle members.','Cipta akaun atau log masuk untuk mengurus maklumat penjagaan bersama.','创建账号或登录，以管理共享护理信息。'],['Designed for dementia care support · Not a medical device','Direka untuk sokongan penjagaan demensia · Bukan alat perubatan','为失智症护理支持而设计 · 非医疗器械'],['Academic demonstration:','Demonstrasi akademik:','学术演示：'],['The listed facilities and starter documents are fictional examples. This platform does not provide diagnosis, prescriptions, emergency response or verified care referrals.','Kemudahan dan dokumen permulaan ialah contoh rekaan. Platform ini tidak menyediakan diagnosis, preskripsi, respons kecemasan atau rujukan yang disahkan.','所列机构和初始文档均为虚构示例。本平台不提供诊断、处方、紧急响应或经过验证的转介。'],
['All preloaded facilities are fictional placeholders, not real clinics or providers. Replace with independently checked sources and contact information before public use.','Semua kemudahan sedia ada ialah contoh rekaan, bukan penyedia sebenar. Gantikan dengan sumber dan maklumat hubungan yang disahkan sebelum penggunaan awam.','预置机构均为虚构示例，并非真实服务提供者。公开使用前须替换为经独立核实的信息。'],['This is a prototype, not a clinical record system. Do not enter real patient names, diagnoses, or sensitive medical data in the demo.','Ini ialah prototaip, bukan sistem rekod klinikal. Jangan masukkan nama pesakit, diagnosis atau data perubatan sensitif sebenar.','本系统为原型，并非临床记录系统。请勿输入真实患者姓名、诊断或敏感医疗数据。'],['Not a medical chart. Store only demonstration or non-sensitive information here until proper privacy, consent, access auditing and data protection measures are implemented.','Bukan rekod perubatan. Simpan maklumat demonstrasi atau tidak sensitif sahaja sehingga perlindungan data yang sesuai dilaksanakan.','这不是医疗病历。在完善隐私、同意、访问审计及数据保护措施之前，只能保存演示或非敏感信息。'],['Demo information is not a real referral. Verify official contact details independently before contacting a service.','Maklumat demo bukan rujukan sebenar. Sahkan butiran hubungan rasmi sebelum menghubungi perkhidmatan.','演示信息不是真实转介。联系服务前请独立核实官方联系方式。']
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
['New task (e.g. prepare appointment notes)','Tugas baharu (cth. sediakan nota janji temu)','新任务（例如准备就诊笔记）'],['e.g. My Family Care Team','cth. Pasukan Penjagaan Keluarga','例如：我的家庭护理团队'],['Non-sensitive daily observations','Pemerhatian harian yang tidak sensitif','非敏感的日常观察'],['Optional demo readings; avoid real patient data','Bacaan demo pilihan; elakkan data pesakit sebenar','可选演示数值；请勿填写真实患者数据'],['Non-diagnostic observations or triggers','Pemerhatian atau pencetus bukan diagnostik','非诊断性的观察或诱因'],['Walk, games, conversation, rest...','Berjalan, permainan, perbualan, rehat...','散步、游戏、交谈、休息…'],['Anything the care team should know (avoid sensitive clinical details in demo)','Apa-apa yang perlu diketahui pasukan penjagaan (elakkan data klinikal sensitif)','护理团队需要了解的事项（请勿填写敏感临床信息）'],['Official facility name','Nama rasmi kemudahan','机构正式名称'],['Brief description and services','Penerangan ringkas dan perkhidmatan','简要描述及服务'],['Caregiving guide title','Tajuk panduan penjagaan','护理指南标题'],['Paste reviewed source material; include bibliographic details in your final system.','Tampal bahan sumber yang disemak; sertakan maklumat rujukan dalam sistem akhir.','粘贴经过审核的资料；最终系统中应包含来源详情。'],['Hello! I can help you find relevant information from the caregiving knowledge base. Ask about daily routines, home safety, communication or caregiver support.','Halo! Saya boleh membantu mencari maklumat dalam pangkalan pengetahuan penjagaan. Tanyakan tentang rutin, keselamatan rumah, komunikasi atau sokongan penjaga.','您好！我可以从护理知识库中查找相关信息。您可以询问日常安排、居家安全、沟通或护理者支持。'],['How can I improve home safety?','Bagaimana saya boleh meningkatkan keselamatan di rumah?','如何改善居家安全？'],['Tips for repeated questions','Petua untuk soalan berulang','如何应对重复提问'],['How can caregivers avoid burnout?','Bagaimana penjaga boleh mengelakkan keletihan melampau?','护理者如何避免过度疲惫？'],['Search services, locations, care types...','Cari perkhidmatan, lokasi, jenis penjagaan...','搜索服务、地点或护理类型…']
);
for (const [en, ms, zh] of translations) dictionary[en] = {ms, zh};
document.documentElement.lang = localStorage.getItem('carebridge_language') === 'zh' ? 'zh-Hans' : (localStorage.getItem('carebridge_language') || 'en');
translations.push(
['sample resources','sumber contoh','条示例资源'],['matching sample listings','senarai contoh yang sepadan','条匹配的示例资源'],['Malaysia · Demo','Malaysia · Demo','马来西亚 · 演示'],['Create a Care Circle to start coordinating tasks with family members.','Cipta kumpulan penjagaan untuk menyelaras tugas bersama keluarga.','创建护理圈，开始与家人协调护理任务。'],['Rest, regular breaks, and sharing responsibilities can make caregiving more sustainable.','Rehat dan perkongsian tanggungjawab membantu penjagaan yang berterusan.','休息、定期放松和分担责任有助于持续护理。'],['Create your first shared care task above.','Cipta tugas penjagaan bersama yang pertama di atas.','在上方创建第一个共享护理任务。'],['Start by creating a private space for your care team.','Mulakan dengan mencipta ruang peribadi untuk pasukan penjagaan anda.','首先为您的护理团队创建私人空间。'],['Only independently checked, non-demo entries should be marked verified.','Hanya entri bukan demo yang diperiksa secara bebas boleh ditandakan sebagai disahkan.','只有经过独立核实的非演示条目才能标记为已验证。'],['Documents remain unreviewed until a separate clinical/source review process is completed.','Dokumen kekal belum disemak sehingga semakan klinikal dan sumber selesai.','文档须完成独立的临床和来源审核后才能视为已审核。'],['Care recipient not specified','Penerima penjagaan tidak dinyatakan','未指定护理对象'],['No mood','Tiada suasana hati','未填写情绪'],['Content (mood)','Puas','愉快'],['Flexible','Fleksibel','时间灵活'],['Searching the knowledge base','Mencari dalam pangkalan pengetahuan','正在搜索知识库'],['Offline retrieval excerpts (LLM not configured)','Petikan carian luar talian (LLM tidak dikonfigurasi)','离线检索摘要（未配置大语言模型）'],['LLM generated with retrieved context','Dijana LLM menggunakan konteks yang dicari','由语言模型根据检索内容生成'],['Incorrect email or password','E-mel atau kata laluan salah','邮箱或密码不正确'],['This email is already registered','E-mel ini sudah didaftarkan','该邮箱已注册'],['Please sign in first','Sila log masuk dahulu','请先登录'],['Enter your email and password.','Masukkan e-mel dan kata laluan anda.','请输入邮箱和密码。'],['Signed out.','Telah log keluar.','已退出登录。'],['Care Circle created.','Kumpulan penjagaan telah dicipta.','护理圈已创建。'],['Registered member added.','Ahli berdaftar telah ditambah.','已添加注册成员。'],['Task added.','Tugas telah ditambah.','任务已添加。'],['Care log saved.','Log penjagaan telah disimpan.','护理日志已保存。'],['Resource added — pending verification.','Sumber ditambah — menunggu pengesahan.','资源已添加，等待验证。'],['Verification status updated.','Status pengesahan dikemas kini.','验证状态已更新。']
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
translations.push(['Fictional patient profile (optional)','Profil pesakit rekaan (pilihan)','虚构患者资料（可选）'],['No profile — general search','Tiada profil — carian umum','不选择患者，进行一般搜索'],['Research tutorials · original papers','Tutorial penyelidikan · artikel asal','研究教程 · 论文原文'],['Read original paper','Baca artikel asal','阅读论文原文'],['Read original paper ↗','Baca artikel asal ↗','阅读论文原文 ↗'],['Fictional examples only. Selecting a profile influences document ranking; it is not a diagnosis. These examples are not actual patient records.','Contoh rekaan sahaja. Pemilihan profil mempengaruhi susunan dokumen dan bukan diagnosis.','仅为虚构示例。选择资料会影响文档排序，不构成诊断；这些不是真实患者记录。']);
for (const [en, ms, zh] of translations) dictionary[en] = {ms, zh};
translations.push(['Local BGE-M3 semantic retrieval','Carian semantik BGE-M3 setempat','本地 BGE-M3 语义检索']);
for (const [en, ms, zh] of translations) dictionary[en] = {ms, zh};
translations.push(
['Use care circle records for recommendations','Gunakan rekod kumpulan penjagaan untuk cadangan','使用护理圈记录推荐教程'],
['General search — do not use care records','Carian umum — jangan gunakan rekod penjagaan','普通搜索：不使用护理记录'],
['Sign in to use records from a care circle you belong to.','Log masuk untuk menggunakan rekod kumpulan penjagaan anda.','登录后可使用您所属护理圈的记录。'],
['Uses the care stage and up to three recent care logs for local retrieval. Records stay on this server. Do not enter real patient information in this demo.','Menggunakan tahap penjagaan dan sehingga tiga log terkini untuk carian setempat. Rekod kekal pada pelayan ini. Jangan masukkan maklumat pesakit sebenar.','本地检索会使用护理阶段和最多三条近期护理日志。记录保留在此服务器；演示版请勿输入真实患者信息。'],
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
translations.push(['Long-term summary saved','Ringkasan jangka panjang disimpan','长期摘要已保存'],['Could not save long-term summary','Ringkasan jangka panjang tidak dapat disimpan','长期摘要保存失败'],['When external AI is enabled, your question, up to six recent messages, saved summary and retrieved tutorial excerpts may be sent to the provider. When signed in, a summary is generated and saved in the local database for future personalization. Selected care logs remain on this server and are not sent directly. Do not include personal or sensitive information in this demo.','Apabila AI luaran diaktifkan, soalan, sehingga enam mesej terkini, ringkasan dan petikan tutorial boleh dihantar kepada penyedia. Apabila log masuk, ringkasan disimpan dalam pangkalan data tempatan. Log penjagaan tidak dihantar secara langsung. Jangan masukkan data sensitif.','开启外部 AI 后，问题、最多六条近期消息、已保存摘要及检索到的教程摘要可能发送给服务商。登录后，对话摘要会保存到本地数据库以供后续个性化使用。护理日志不会被直接发送。本演示请勿输入个人或敏感信息。']);
for (const [en, ms, zh] of translations) dictionary[en] = {ms, zh};
translations.push(
['The assistant automatically uses your authorized care profile and recent records when relevant. Conversation history and saved summaries provide context.','Pembantu secara automatik menggunakan profil penjagaan dan rekod terkini yang dibenarkan apabila berkaitan. Sejarah perbualan dan ringkasan tersimpan memberikan konteks.','需要时，助手会自动使用您有权限访问的护理资料和近期记录，并结合聊天记录及已保存的摘要。'],['If your account has multiple care recipients, include the person\'s name when asking about their care. Recent care records stay on this server for retrieval; your question, recent messages, saved summary and retrieved tutorial excerpts may be sent to the AI provider.','Jika akaun anda mempunyai beberapa penerima penjagaan, nyatakan nama mereka dalam soalan. Rekod terkini kekal pada pelayan ini; soalan, mesej terkini, ringkasan dan petikan tutorial boleh dihantar kepada penyedia AI.','如果账号关联多位护理对象，请在护理问题中写明姓名。近期护理记录仅在本服务器用于检索；您的问题、近期聊天、已保存的摘要和检索到的教程片段可能发送给 AI 服务商。'],['Care record draft','Draf rekod penjagaan','护理记录草稿'],['Check the date and edit the observation before saving.','Semak tarikh dan sunting pemerhatian sebelum menyimpan.','请核对日期并修改记录内容，确认后保存。'],['Observation date','Tarikh pemerhatian','观察日期'],['Observation','Pemerhatian','观察记录'],['Confirm and save record','Sahkan dan simpan rekod','确认保存记录'],['Care record saved.','Rekod penjagaan disimpan.','护理记录已保存。'],['Edit care record','Sunting rekod penjagaan','编辑护理记录'],['Edit record','Sunting rekod','编辑记录'],['Save changes','Simpan perubahan','保存修改'],['Prepare care record','Sediakan rekod penjagaan','将这条消息整理成护理记录'],['Please review the draft before saving.','Sila semak draf sebelum menyimpan.','请检查草稿，确认后保存。'],['Care recipient profile','Profil penerima penjagaan','护理对象资料'],['Fictional demo profile','Profil demo rekaan','虚构演示资料'],['Sleep care family demo','Demo keluarga penjagaan tidur','睡眠护理家属演示'],['Bathing care family demo','Demo keluarga penjagaan mandi','洗澡护理家属演示'],['Repetition care family demo','Demo keluarga soalan berulang','反复提问家属演示'],['Vitals','Tanda vital','体征'],['Try the family care question','Cuba soalan penjagaan keluarga','试用家属护理提问'],['Translated from the previous answer; sources shown are carried over.','Diterjemahkan daripada jawapan terdahulu; sumber yang dipaparkan dikekalkan.','根据上一条回答翻译，保留原有来源。'],['Sources from the previous answer','Sumber daripada jawapan terdahulu','上一条回答的来源'],["If your account has multiple care recipients, include the person's name when asking about their care. Your question, recent messages, saved summary and retrieved tutorial excerpts may be sent to the AI provider. When you explicitly request translation of a dated care record, its displayed fields are sent to the configured AI for translation.",'Jika akaun mempunyai beberapa penerima penjagaan, nyatakan nama dalam soalan. Soalan, mesej terkini, ringkasan dan petikan tutorial boleh dihantar kepada penyedia AI. Jika anda meminta terjemahan rekod bertarikh secara khusus, medan yang dipaparkan akan dihantar kepada AI.','如果账号关联多位护理对象，请在护理问题中写明姓名。问题、近期聊天、摘要和教程片段可能发送给 AI 服务商。当你明确要求翻译某一天的护理记录时，该条记录的显示字段会发送给已配置的 AI 翻译。'],['Explicitly request a translation and include the record date','Minta terjemahan secara jelas dan sertakan tarikh rekod','请明确提出翻译请求并写明记录日期'],['Please specify one record date as YYYY-MM-DD','Sila nyatakan satu tarikh rekod sebagai YYYY-MM-DD','请按 YYYY-MM-DD 格式写明一条记录的日期'],['Identify one care recipient before translating a record','Kenal pasti satu penerima penjagaan sebelum menterjemah rekod','翻译记录前请先写明护理对象'],['No care record was found for that date','Tiada rekod penjagaan pada tarikh tersebut','没有找到该日期的护理记录'],['More than one record exists on that date. Include its record ID, for example #123.','Terdapat beberapa rekod pada tarikh itu. Sertakan ID rekod, contohnya #123.','该日期有多条记录，请附上记录编号，例如 #123。'],['This record has no displayed text to translate','Rekod ini tidak mempunyai teks untuk diterjemahkan','这条记录没有可翻译的显示内容'],['This record is too long to translate in one request','Rekod ini terlalu panjang untuk diterjemahkan sekaligus','这条记录太长，无法一次翻译'],['Clear chat','Kosongkan perbualan','清空聊天'],['Clear this chat? Your saved long-term summary will remain.','Kosongkan perbualan ini? Ringkasan jangka panjang yang disimpan akan kekal.','清空当前聊天？已保存的长期摘要会保留。'],['Confirm clear','Sahkan kosongkan','确认清空'],['Follow-up','Soalan susulan','追问'],['Cancel','Batal','取消'],['View knowledge document text','Lihat teks dokumen pengetahuan','查看知识库文档内容'],['Demonstration document, not clinically reviewed.','Dokumen demonstrasi, belum disemak secara klinikal.','演示文档，未经临床审核。'],['LLM generated from knowledge database documents','Dijana AI daripada dokumen pangkalan pengetahuan','由 AI 根据知识库数据库文档生成'],['Knowledge database document text','Teks dokumen pangkalan pengetahuan','知识库数据库文档内容'],['Selected knowledge document not found','Dokumen pengetahuan yang dipilih tidak ditemui','没有找到所选知识文档'],['Care guidance and conversation','Panduan penjagaan dan perbualan','护理指导与对话'],['AI assistant','Pembantu AI','AI 助手'],['The AI decides when care sources are needed and follows your requested response language.','AI menentukan bila sumber penjagaan diperlukan dan mengikut bahasa jawapan yang anda minta.','AI 会判断何时需要检索护理资料，并按您要求的语言回答。'],['Thinking','Sedang berfikir','正在思考'],['Care Agent','Ejen Penjagaan','护理助手'],['Find personalised support','Cari sokongan peribadi','查找个性化支持'],['PERSONALISED SUPPORT','SOKONGAN DIPERIBADIKAN','个性化护理支持'],['Find care guidance and coordinate support.','Cari panduan penjagaan dan selaraskan sokongan.','查找护理指南并协调支持。'],['Ask about care, explore services and organise tasks.','Tanya tentang penjagaan, terokai perkhidmatan dan urus tugas.','咨询护理问题、查找服务并管理任务。'],['Sign in to use Care Agent','Log masuk untuk menggunakan Ejen Penjagaan','登录后使用护理助手'],['Your selected care circle is accessed only with membership.','Hanya ahli boleh mengakses kumpulan penjagaan yang dipilih.','只有护理圈成员才能访问所选记录。'],['Demo only: resources may be fictional or unverified. This assistant does not diagnose or arrange appointments.','Demo sahaja: sumber mungkin rekaan atau belum disahkan. Pembantu ini tidak mendiagnosis atau membuat janji temu.','仅供演示：机构可能是虚构或未核实的。本助手不作诊断，也不会替您预约。'],['What would you like help with?','Apakah bantuan yang anda perlukan?','您需要什么帮助？'],['Choose a tool or let the assistant select one.','Pilih alat atau biarkan pembantu memilih.','选择工具，或让助手自动选择。'],['Care circle (optional)','Kumpulan penjagaan (pilihan)','护理圈（可选）'],['No care records','Tiada rekod penjagaan','不使用护理记录'],['Assistant tool','Alat pembantu','助手工具'],['Identify needs','Kenal pasti keperluan','识别需求'],['Recent care records','Rekod penjagaan terkini','查看近期护理记录'],['Summarise records','Ringkaskan rekod','护理记录摘要'],['Compare recent records','Bandingkan rekod terkini','对比近期记录'],['Find care tutorials','Cari tutorial penjagaan','查找护理教程'],['Find care services','Cari perkhidmatan penjagaan','查找护理机构'],['Prepare a care task','Sediakan tugas penjagaan','拟定护理任务'],['Prepare appointment questions','Sediakan soalan janji temu','整理预约问题'],['Task title','Tajuk tugas','任务名称'],['Question or request','Soalan atau permintaan','问题或需求'],['For example: find day care in Kuala Lumpur','Contohnya: cari penjagaan siang di Kuala Lumpur','例如：查找吉隆坡的日间护理服务'],['City (optional)','Bandar (pilihan)','城市（可选）'],['Service type (optional)','Jenis perkhidmatan (pilihan)','服务类型（可选）'],['Due date (optional)','Tarikh akhir (pilihan)','截止日期（可选）'],['Find support','Cari sokongan','查找支持'],['View saved items','Lihat item disimpan','查看我的收藏'],['Selected care records stay on this server. Keywords are not a diagnosis.','Rekod penjagaan kekal pada pelayan ini. Kata kunci bukan diagnosis.','所选护理记录保留在本服务器。关键词识别不构成诊断。'],['Assistant results','Hasil pembantu','助手结果'],['Sources and matching details are shown below.','Sumber dan butiran padanan ditunjukkan di bawah.','来源和匹配依据显示在下方。'],['Start with a question','Mulakan dengan soalan','从一个问题开始'],['Ask about care needs, resources or your care circle.','Tanya tentang keperluan, sumber atau kumpulan penjagaan.','询问护理需求、机构或护理圈。'],['Identified needs:','Keperluan dikenal pasti:','识别到的需求：'],['Choose a city to narrow the results.','Pilih bandar untuk mengecilkan hasil.','选择城市以缩小搜索范围。'],['Suggested service filter:','Penapis perkhidmatan dicadangkan:','建议的服务筛选：'],['Recorded mentions, not a diagnosis','Catatan disebut, bukan diagnosis','记录中的提及次数，不是诊断'],['Confirm and add task','Sahkan dan tambah tugas','确认添加任务'],['When to seek help:','Bila perlu mendapatkan bantuan:','何时寻求帮助：'],['Read original source ↗','Baca sumber asal ↗','阅读原始来源 ↗'],['Save','Simpan','收藏'],['Helpful','Membantu','有帮助'],['Not helpful','Tidak membantu','不合适'],['Prepare appointment questions','Sediakan soalan janji temu','整理预约问题'],['No matching items found.','Tiada item sepadan.','没有找到匹配内容。'],['Saved items are private to your account.','Item disimpan adalah peribadi untuk akaun anda.','收藏仅对您的账号可见。'],['Feedback saved.','Maklum balas disimpan.','反馈已保存。'],['Saved to favorites.','Disimpan ke kegemaran.','已收藏。'],['Task added to your care circle.','Tugas ditambah ke kumpulan penjagaan anda.','任务已添加到护理圈。'],['Task was already added.','Tugas sudah ditambah.','任务已经添加。'],['Enter a question or request first.','Masukkan soalan atau permintaan dahulu.','请先输入问题或需求。'],['Select a care circle for this tool','Pilih kumpulan penjagaan untuk alat ini','此功能需要选择护理圈'],['Most recent recorded observations; not a clinical summary or diagnosis.','Pemerhatian terkini yang direkodkan; bukan diagnosis klinikal.','以下为近期记录，不是临床摘要或诊断。'],['Keyword matches from your question and selected records; not a diagnosis.','Padanan kata kunci daripada soalan dan rekod; bukan diagnosis.','根据问题和所选记录匹配的关键词，不构成诊断。'],['Counts reflect keyword mentions in at most 30 records, not symptom frequency or a clinical trend.','Kiraan berdasarkan kata kunci dalam sehingga 30 rekod, bukan trend klinikal.','计数只表示最多 30 条记录中关键词出现的次数，不代表症状频率或临床趋势。'],['Fictional and unverified listings are not real referrals. Verify current information independently.','Senarai rekaan dan belum disahkan bukan rujukan sebenar. Sahkan maklumat secara bebas.','虚构和未核实的条目不是真实转介，请独立核实最新信息。'],['Task draft only. Confirm to add it to the selected care circle.','Draf tugas sahaja. Sahkan untuk menambahnya.','这只是任务草稿，确认后才会添加到护理圈。'],['Preparation only; no appointment has been made. Demo listings are fictional.','Untuk persediaan sahaja; tiada janji temu dibuat. Senarai demo adalah rekaan.','仅整理预约准备信息，尚未预约。演示机构为虚构资料。'],['Select an institution to prepare appointment questions.','Pilih institusi untuk menyediakan soalan janji temu.','请选择机构以整理预约问题。']
);
for (const [en, ms, zh] of translations) dictionary[en] = {ms, zh};

Object.assign(dictionary, Object.fromEntries([
  ['Care Facility Map','Peta Pusat Penjagaan','护理机构地图'],
  ['Compare services and budgets','Bandingkan perkhidmatan dan bajet','比较护理服务和预算'],
  ['Compare example care options by location, service and monthly budget.','Bandingkan pilihan contoh mengikut lokasi, perkhidmatan dan bajet bulanan.','按地区、服务和每月预算比较模拟护理机构。'],
  ['Open facility map','Buka peta pusat penjagaan','打开护理机构地图'],
  ['Ask the assistant','Tanya pembantu','问护理助手'],
  ['All facilities, coordinates, prices and reviews on this page are fictional examples.','Semua pusat, koordinat, harga dan ulasan pada halaman ini ialah contoh rekaan.','此页的机构、坐标、费用及评论均为虚构示例。'],
  ['Facility locations map','Peta lokasi pusat penjagaan','机构位置地图'],
  ['Facility name or keyword','Nama pusat atau kata kunci','机构名称或关键词'],
  ['Service type','Jenis perkhidmatan','服务类型'],
  ['Monthly budget limit (RM)','Had bajet bulanan (RM)','每月预算上限（RM）'],
  ['Minimum rating','Penilaian minimum','最低评分'],
  ['Any rating','Semua penilaian','不限评分'],
  ['Care language','Bahasa penjagaan','护理服务语言'],
  ['Any language','Semua bahasa','不限语言'],
  ['Mandarin','Mandarin','普通话'],
  ['Tamil','Tamil','泰米尔语'],
  ['Availability','Kekosongan','名额状态'],
  ['Any availability','Semua status kekosongan','不限名额状态'],
  ['Places available','Ada kekosongan','有空位'],
  ['Waiting list','Senarai menunggu','候补'],
  ['Day care','Penjagaan siang','日间护理'],
  ['Residential care','Penjagaan kediaman','住宿护理'],
  ['Respite care','Penjagaan sementara','短期喘息照护'],
  ['Home care','Penjagaan di rumah','居家护理'],
  ['Memory care','Penjagaan memori','记忆照护'],
  ['Sort by','Susun mengikut','排序方式'],
  ['Recommended','Disyorkan','推荐顺序'],
  ['Lowest monthly cost','Kos bulanan terendah','月费由低到高'],
  ['Highest rating','Penilaian tertinggi','评分由高到低'],
  ['Wheelchair access','Akses kerusi roda','轮椅通行'],
  ['Transport offered','Pengangkutan disediakan','提供接送'],
  ['Apply filters','Guna penapis','应用筛选'],
  ['Fit results','Tunjukkan semua hasil','显示全部结果'],
  ['Select a pin or a listing to see its details.','Pilih pin atau senarai untuk melihat butirannya.','选择地图标记或列表中的机构查看详情。'],
  ['Matching facilities','Pusat yang sepadan','匹配机构'],
  ['Loading facilities…','Memuatkan pusat penjagaan…','正在加载护理机构…'],
  ['results','hasil','条结果'],
  ['month','bulan','月'],
  ['No matching facilities','Tiada pusat sepadan','没有匹配的机构'],
  ['Try widening your area or budget.','Cuba luaskan kawasan atau bajet anda.','试试扩大地区范围或预算。'],
  ['Details and demo reviews','Butiran dan ulasan demo','机构详情与模拟评论'],
  ['City or state','Bandar atau negeri','城市或州属'],
  ['Too many details to translate together. Ask about a shorter period.','Terlalu banyak butiran untuk diterjemahkan bersama. Tanya tentang tempoh yang lebih pendek.','记录内容过长，无法同时翻译。请缩小查询日期范围。'],
  ['AI translation is unavailable. Showing original record text.','Terjemahan AI tidak tersedia. Teks rekod asal dipaparkan.','AI 翻译暂不可用，正在显示原始记录。'],
  ['Staffing','Kakitangan','护理人员配置'],
  ['Patient Status','Keadaan Pesakit','患者近况'],
  ['Open patient status','Buka keadaan pesakit','打开患者近况'],
  ['Ask about recent care records','Tanya tentang rekod penjagaan terkini','查询近期护理记录'],
  ['Get a plain-language answer from recent care records.','Dapatkan jawapan yang mudah difahami daripada rekod penjagaan terkini.','用自然语言查询近期护理记录。'],
  ['Sign in to view patient status','Log masuk untuk melihat keadaan pesakit','登录后查看患者近况'],
  ['Ask about care records','Tanya tentang rekod penjagaan','查询护理记录'],
  ['Ask about medications taken, recent symptoms, or daily observations.','Tanya tentang ubat yang diambil, gejala terkini atau pemerhatian harian.','可以查询用药、近期症状或日常观察。'],
  ['Care recipient','Penerima penjagaan','护理对象'],
  ['Choose a care recipient','Pilih penerima penjagaan','选择护理对象'],
  ['Open care logs','Buka log penjagaan','打开护理日志'],
  ['Use AI to translate and summarize','Guna AI untuk menterjemah dan meringkas','使用 AI 翻译和摘要'],
  ['When enabled, selected care log fields are sent to the configured AI provider. With AI off, logged text stays in its original language.','Jika didayakan, medan log terpilih dihantar kepada penyedia AI yang dikonfigurasi. Apabila AI dimatikan, teks kekal dalam bahasa asal.','开启后，选中的日志字段会发送给配置的 AI 服务商。关闭时，日志文本保留原语言。'],
  ['Answers are based on the selected care circle’s records. Original entries are available below each answer.','Jawapan berdasarkan rekod kumpulan penjagaan yang dipilih. Rekod asal tersedia di bawah setiap jawapan.','回答依据所选护理圈的记录，可在回答下方展开原始条目。'],
  ['View original care records','Lihat rekod penjagaan asal','查看原始护理记录'],
  ['Checking care records…','Menyemak rekod penjagaan…','正在查询护理记录…'],
  ['Ask about recent care','Tanya tentang penjagaan terkini','询问患者近况'],
  ['What medication has the patient taken recently?','Apakah ubat yang diambil pesakit baru-baru ini?','患者最近用了什么药？'],
  ['What incidents or symptoms were recorded recently?','Apakah episod atau gejala yang direkodkan baru-baru ini?','患者最近记录了哪些发作或症状？'],
  ['How has the patient been recently?','Bagaimanakah keadaan pesakit baru-baru ini?','患者最近情况怎么样？'],
  ['Medications taken','Ubat yang diambil','已用药物'],
  ['Episodes or symptoms','Episod atau gejala','发作或症状'],
  ['A previous answer used care records.','Jawapan terdahulu menggunakan rekod penjagaan.','上一轮回答使用了护理记录。'],
  ['The website language changes menus and labels. You can ask the assistant to reply in your preferred language.','Bahasa laman menukar menu dan label. Anda boleh meminta pembantu membalas dalam bahasa pilihan anda.','网站语言会改变菜单和标签。您可以要求助手用指定语言回答。']
].map(([en,ms,zh])=>[en,{ms,zh}])));

for (const [en, ms, zh] of [["Assistant","Pembantu","助手"],
["CareBridge Assistant","Pembantu CareBridge","CareBridge 助手"],
["Close assistant","Tutup pembantu","关闭助手"],
["Use external AI","Guna AI luaran","使用外部 AI"],
["AI may process the question and relevant care record fields.","AI boleh memproses soalan dan medan rekod yang berkaitan.","AI 可能处理问题和相关护理记录字段。"],
["Open assistant","Buka pembantu","打开助手"],
["Use the assistant","Guna pembantu","使用助手"],
["How can I help?","Bagaimana saya boleh membantu?","需要什么帮助？"],
["Ask about care records, find facilities or coordinate care.","Tanya tentang rekod, cari pusat atau selaraskan penjagaan.","查询护理记录、搜索机构或协调照护。"],
["Find care facilities in Kuala Lumpur under RM 3000 per month","Cari pusat penjagaan di Kuala Lumpur dengan bajet di bawah RM 3000 sebulan","帮我查吉隆坡每月 RM 3000 以下的护理机构"],
["Help me record a care observation","Catatkan pemerhatian penjagaan","请帮我记录护理观察"],
["Care guides","Panduan penjagaan","护理指南"],
["Choose a guide","Pilih panduan","选择一篇指南"],
["Select a guide to read it or ask the assistant a question.","Pilih panduan untuk membaca atau bertanya kepada pembantu.","选择一篇指南阅读，或向助手提问。"],
["Tell me about this guide","Terangkan panduan ini","介绍这篇指南"],
["Ask about this guide","Tanya tentang panduan ini","向助手询问这篇指南"],
["Explore source-linked information from the caregiving document library.","Terokai maklumat bersumber dalam perpustakaan penjagaan.","浏览有来源的护理知识文档。"],
["Review recent observations and ask about care records.","Semak pemerhatian terkini dan tanya tentang rekod penjagaan.","查看近期观察，询问护理记录。"],
["Review the fields before saving them to the care log.","Semak medan sebelum menyimpan ke log penjagaan.","保存到日志前，请检查各项内容。"],
["Why it matches","Sebab padanan","匹配原因"],
["Saved preferences applied","Pilihan tersimpan digunakan","已应用的保存偏好"],
["Try a broader search","Cuba carian yang lebih luas","放宽筛选条件"],
["Care Schedule","Jadual Penjagaan","护理排班"],
["Coordinate caregiver shifts","Selaras syif penjaga","协调护理人员班次"],
["Confirm unavailable times, plan shifts and prepare care handovers.","Sahkan waktu tidak lapang, rancang syif dan sediakan serah tugas.","确认不可用时段、安排班次并准备交接。"],
["Sign in to use the care schedule","Log masuk untuk menggunakan jadual penjagaan","登录后使用护理排班"],
["Care handover","Serah tugas penjagaan","照护交接"],
["Handover date","Tarikh serah tugas","交接日期"],
["Prepare care handover","Sediakan serah tugas penjagaan","生成交接摘要"],
["Prepare a care handover","Sediakan serah tugas penjagaan","请生成照护交接摘要"],
["Prepare a brief from recorded observations for a selected date.","Sediakan ringkasan pemerhatian yang direkodkan bagi tarikh terpilih.","根据记录整理指定日期的交接摘要。"],
["I am unavailable on ","Saya tidak lapang pada ","我没空的时间是 "],
["I am unavailable on Tuesday 09:00–12:00","Saya tidak lapang pada hari Selasa 09:00–12:00","我星期二 09:00–12:00 没空"],
["Preview the care schedule","Pratonton jadual penjagaan","请预览护理排班"],
["Unavailable time draft","Draf waktu tidak lapang","不可用时段草稿"],
["Check these entries manually","Semak entri ini secara manual","请手动核对这些内容"],
["Date","Tarikh","日期"],
["Start time","Waktu mula","开始时间"],
["End time","Waktu tamat","结束时间"],
["Start date","Tarikh mula","起始日期"],
["End date","Tarikh akhir","结束日期"],
["Actions","Tindakan","操作"],
["Remove","Buang","移除"],
["Load dates","Muatkan tarikh","读取日期范围"],
["No unavailable periods entered for this range.","Tiada waktu tidak lapang dimasukkan untuk julat ini.","此日期范围内没有填写不可用时段。"],
["Add unavailable time","Tambah waktu tidak lapang","添加不可用时段"],
["Confirm unavailable times","Sahkan waktu tidak lapang","确认不可用时段"],
["Unavailable times saved.","Waktu tidak lapang disimpan.","不可用时段已保存。"],
["Open care schedule","Buka jadual penjagaan","打开护理排班"],
["My unavailable times","Waktu saya tidak lapang","我的不可用时段"],
["Add periods when you cannot cover a shift. Confirm the whole date range when it is ready.","Tambah tempoh anda tidak boleh mengambil syif. Sahkan semua tarikh apabila siap.","添加不能值班的时段，填写完成后确认整个日期范围。"],
["Caregiver availability","Kelapangan penjaga","护理人员时间"],
["Days each caregiver has reviewed in the selected range.","Hari yang disemak oleh setiap penjaga dalam julat terpilih.","每位照护者在所选日期范围内已确认的天数。"],
["Confirmed days","Hari disahkan","已确认天数"],
["Unavailable periods","Waktu tidak lapang","不可用时段"],
["periods","tempoh","个时段"],
["None entered","Tiada entri","未填写"],
["Plan care shifts","Rancang syif penjagaan","安排护理班次"],
["Preview assignments and gaps before the owner publishes a schedule.","Pratonton tugasan dan kekosongan sebelum pemilik menerbitkan jadual.","护理圈负责人发布前，可以预览人员安排与空缺。"],
["Replan part of a published schedule","Jadualkan semula sebahagian jadual","重排已发布的部分班次"],
["Create a new schedule","Cipta jadual baharu","创建新排班"],
["Add shift slot","Tambah slot syif","添加班次时段"],
["Preview care schedule","Pratonton jadual penjagaan","预览护理排班"],
["Review schedule draft","Semak draf jadual","审核排班草稿"],
["Schedule coverage needs attention","Liputan jadual perlu disemak","请核对排班覆盖缺口"],
["Shift hours","Waktu syif","班次时段"],
["Unassigned","Belum ditugaskan","未分配"],
["Only the care circle owner can publish a schedule.","Hanya pemilik kumpulan penjagaan boleh menerbitkan jadual.","只有护理圈负责人可以发布排班。"],
["Confirm and publish schedule","Sahkan dan terbitkan jadual","确认并发布排班"],
["Schedule published.","Jadual diterbitkan.","排班已发布。"],
["Published schedules","Jadual yang diterbitkan","已发布排班"],
["assigned shifts","syif ditugaskan","个已分配班次"],
["Former member","Bekas ahli","前成员"],
["Memory","Ingatan","记忆"],
["Assistant Memory","Ingatan Pembantu","助手记忆"],
["Manage assistant memory","Urus ingatan pembantu","管理助手记忆"],
["Review your conversation, saved summary and confirmed preferences.","Semak perbualan, ringkasan tersimpan dan pilihan yang disahkan.","查看对话、已保存摘要和已确认的偏好。"],
["Sign in to manage assistant memory","Log masuk untuk mengurus ingatan pembantu","登录后管理助手记忆"],
["Memory scope","Skop ingatan","记忆范围"],
["General assistant memory","Ingatan umum pembantu","通用助手记忆"],
["Thread memory","Ingatan perbualan","线程记忆"],
["Recent turns from the selected conversation.","Giliran terkini daripada perbualan terpilih.","当前会话的近期消息。"],
["No recent turns saved.","Tiada giliran terkini disimpan.","暂无近期消息。"],
["Clear thread","Kosongkan perbualan","清除会话记忆"],
["Clear recent turns in this thread?","Kosongkan giliran terkini dalam perbualan ini?","清除本会话的近期消息？"],
["Thread cleared.","Perbualan dikosongkan.","会话记忆已清除。"],
["Mid-term memory","Ingatan jangka sederhana","中期记忆"],
["A compact summary for this care circle or general chat.","Ringkasan pendek untuk kumpulan penjagaan atau sembang umum.","护理圈或通用会话的摘要。"],
["No summary saved.","Tiada ringkasan disimpan.","暂无摘要。"],
["Clear summary","Kosongkan ringkasan","清除摘要"],
["Clear this saved summary?","Kosongkan ringkasan yang disimpan ini?","清除已保存的摘要？"],
["Summary cleared.","Ringkasan dikosongkan.","摘要已清除。"],
["Long-term preferences","Pilihan jangka panjang","长期偏好"],
["Review, edit or remove the preferences you confirmed.","Semak, sunting atau buang pilihan yang disahkan.","查看、修改或删除已确认的偏好。"],
["No preferences saved.","Tiada pilihan disimpan.","暂无偏好。"],
["Remember a preference","Ingat pilihan","记住一条偏好"],
["Remember this preference: ","Simpan pilihan saya: ","请记住我的偏好："],
["Preference to remember","Pilihan untuk diingati","待保存偏好"],
["Remember this preference","Ingat pilihan ini","确认记住此偏好"],
["Preference saved.","Pilihan disimpan.","偏好已保存。"],
["Preference removed.","Pilihan dibuang.","偏好已移除。"],
["Answer language","Bahasa jawapan","回答语言"],
["Recent care records","Rekod penjagaan terkini","近期护理记录"]]) dictionary[en.trim()] = {ms:ms.trim(),zh:zh.trim()};
Object.assign(dictionary,{
  'Record that':{ms:'Catatkan bahawa',zh:'请记录：'},
  'Draft from a description':{ms:'Draf daripada penerangan',zh:'从自然语言描述生成草稿'},
  'The original description is in the notes. You can fill in the other fields.':{ms:'Penerangan asal ada dalam catatan. Anda boleh mengisi medan lain.',zh:'原始描述已放在备注中，您可以手动填写其他字段。'}
});

Object.assign(dictionary,{
  "Unavailable":{ms:"Tidak lapang",zh:"不可用"},
  "Partially unavailable":{ms:"Sebahagian waktu tidak lapang",zh:"部分不可用"},
  "Click a cell to mark or clear 30 minutes.":{ms:"Klik sel untuk menanda atau mengosongkan 30 minit.",zh:"点击单元格，标记或清除 30 分钟不可用时段。"},
  "Precise start and end times":{ms:"Waktu mula dan tamat yang tepat",zh:"精确设置起止时间"},
  "Time slot":{ms:"Slot masa",zh:"时间段"},
  "Confirmed schedule":{ms:"Jadual yang disahkan",zh:"已确认排班"},
  "Shift conflict":{ms:"Pertindihan syif",zh:"班次冲突"},
  "Locked shift":{ms:"Syif dikunci",zh:"已锁定班次"},
  "Availability spreadsheet":{ms:"Jadual ketersediaan",zh:"可用时间表格"},
  "Schedule spreadsheet":{ms:"Jadual syif berbentuk hamparan",zh:"排班时间表格"},
  "Hold Shift and click to fill or clear a range.":{ms:"Tahan Shift dan klik untuk mengisi atau mengosongkan julat.",zh:"按住 Shift 并点击，可批量标记或清除一段时间。"},
  "Available in this draft":{ms:"Lapang dalam draf ini",zh:"此草稿中可用"},
  "Not submitted":{ms:"Belum dihantar",zh:"未提交"},
  "No unavailable blocks":{ms:"Tiada waktu tidak lapang",zh:"没有不可用时段"},
  "Assigned":{ms:"Ditugaskan",zh:"已分配"},
  "Shift assignment":{ms:"Tugasan syif",zh:"班次分配"}
});

Object.assign(dictionary,{
  "Natural language care service recommendation":{ms:"Cadangan perkhidmatan penjagaan bahasa semula jadi",zh:"自然语言照护服务推荐"},
  "Describe your caregiving situation, location, budget, or support needs.":{ms:"Terangkan situasi penjagaan, lokasi, bajet atau keperluan sokongan anda.",zh:"用自然语言描述您的照护场景、所在地区、预算或特殊需求。"},
  "Describe your care needs (e.g. weekday supervision in KL under RM 2000 with transport)...":{ms:"Terangkan keperluan penjagaan anda (cth. pengawasan siang di KL bawah RM 2000 dengan pengangkutan)...",zh:"描述您的照护需求（例如：白天上班，吉隆坡 RM 2000 以内带接送）…"},
  "Recommend services":{ms:"Cadangkan perkhidmatan",zh:"智能推荐服务"},
  "Analyzing…":{ms:"Menganalisis…",zh:"分析推荐中…"},
  "Reset":{ms:"Set semula",zh:"重置"},
  "AI recommended":{ms:"Cadangan AI",zh:"AI 推荐"},
  "Local rules":{ms:"Peraturan setempat",zh:"本地规则推荐"},
  "Local rules (AI unavailable)":{ms:"Peraturan setempat (AI tidak tersedia)",zh:"本地规则推荐（外部 AI 暂不可用）"},
  "I work during the day in Kuala Lumpur and need Mandarin-speaking care under RM 2000 with transport":{ms:"Saya bekerja waktu siang di Kuala Lumpur dan perlukan penjagaan berbahasa Cina bawah RM 2000 dengan pengangkutan",zh:"我白天要上班，想在吉隆坡找每月 RM 2000 以内、会说中文且提供接送的照护服务"},
  "Looking for short-term respite care in Selangor with wheelchair access":{ms:"Mencari penjagaan sementara jangka pendek di Selangor dengan akses kerusi roda",zh:"想在雪兰莪找短期喘息托护，需要轮椅无障碍通道"},
  "My parent tends to wander; recommend highly rated memory care in Penang":{ms:"Ibu bapa saya kerap merayau; cadangkan penjagaan demensia berpenilaian tinggi di Pulau Pinang",zh:"家里长辈容易走失，帮忙推荐槟城评分高的记忆照护机构"}
});
