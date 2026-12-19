// Ready-made designations for invoice lines, grouped by field. Each item is [French, Arabic].
export type DesigCat = { id: string; n: [string, string, string]; items: [string, string][] };
export const DESIG_CATS: DesigCat[] = [
  { id: 'food', n: ['مواد غذائية', 'Produits alimentaires', 'Food'], items: [
    ['PAIN', 'خبز'], ['LAIT 1 L', 'حليب 1 لتر'], ['LAIT POUDRE', 'حليب مجفف'], ['YAOURT', 'ياغورت'], ['FROMAGE', 'جبن'], ['BEURRE 500g', 'زبدة 500غ'], ['ŒUF (plateau de 30)', 'بيض (صحن 30)'],
    ['HUILE 1 L', 'زيت 1 لتر'], ['HUILE 5 L', 'زيت 5 لتر'], ['SUCRE Kg', 'سكر كلغ'], ['FARINE Kg', 'دقيق كلغ'], ['SEMOULE Kg', 'سميد كلغ'], ['RIZ Kg', 'أرز كلغ'], ['PÂTES ALIMENTAIRES Kg', 'معجنات كلغ'],
    ['LENTILLE Kg', 'عدس كلغ'], ['POIS CHICHE Kg', 'حمص كلغ'], ['HARICOT BLANC Kg', 'فاصولياء بيضاء كلغ'], ['CONCENTRÉ DE TOMATE', 'معجون طماطم'], ['THON À LA TOMATE', 'تونة بالطماطم'], ['SARDINES (boîte)', 'سردين (علبة)'],
    ['CAFÉ Kg', 'قهوة كلغ'], ['THÉ Kg', 'شاي كلغ'], ['SEL Kg', 'ملح كلغ'], ['EAU MINÉRALE 1.5 L', 'ماء معدني 1.5 لتر'], ['EAU MINÉRALE 0.5 L', 'ماء معدني 0.5 لتر'], ['JUS DE FRUITS', 'عصير'], ['BOISSON GAZEUSE 2 L', 'مشروب غازي 2 لتر'], ['POMME DE TERRE Kg', 'بطاطا كلغ'], ['TOMATE Kg', 'طماطم كلغ'], ['OIGNON Kg', 'بصل كلغ'], ['VIANDE Kg', 'لحم كلغ'], ['POULET Kg', 'دجاج كلغ'],
  ] },
  { id: 'school', n: ['أدوات مدرسية ومكتبية', 'Fournitures scolaires et de bureau', 'School and office supplies'], items: [
    ['CAHIER 96 pages', 'كراس 96 صفحة'], ['CAHIER 192 pages', 'كراس 192 صفحة'], ['CAHIER DE BROUILLON', 'كراس مسودة'], ['STYLO BILLE', 'قلم حبر جاف'], ['STYLO À ENCRE', 'قلم حبر'], ['CRAYON NOIR', 'قلم رصاص'], ['GOMME', 'ممحاة'], ['TAILLE-CRAYON', 'مبراة'],
    ['RÈGLE 30 cm', 'مسطرة 30 سم'], ['ÉQUERRE', 'مثلث'], ['COMPAS', 'فرجار'], ['COLLE', 'صمغ'], ['CISEAUX', 'مقص'], ['TROUSSE', 'مقلمة'], ['CARTABLE', 'محفظة مدرسية'], ['CRAYONS DE COULEUR (boîte)', 'أقلام تلوين (علبة)'],
    ['FEUTRES (boîte)', 'أقلام لباد (علبة)'], ['PAPIER A4 (ramette)', 'ورق A4 (رزمة)'], ['CLASSEUR', 'ملف حافظ'], ['CHEMISE CARTONNÉE', 'ملف كرتوني'], ['AGRAFEUSE', 'دباسة'], ['AGRAFES (boîte)', 'دبابيس (علبة)'], ['SURLIGNEUR', 'قلم تمييز'], ['MARQUEUR', 'قلم تحديد'], ['TONER / CARTOUCHE D’ENCRE', 'حبر طابعة'],
  ] },
  { id: 'elec', n: ['أجهزة إلكترونية وإعلام آلي', 'Électronique et informatique', 'Electronics and computing'], items: [
    ['ORDINATEUR PORTABLE', 'حاسوب محمول'], ['ORDINATEUR DE BUREAU', 'حاسوب مكتبي'], ['ÉCRAN 24 pouces', 'شاشة 24 بوصة'], ['IMPRIMANTE', 'طابعة'], ['CLAVIER', 'لوحة مفاتيح'], ['SOURIS', 'فأرة'], ['DISQUE DUR EXTERNE', 'قرص صلب خارجي'], ['CLÉ USB 64 Go', 'مفتاح USB 64 غ'],
    ['TÉLÉPHONE PORTABLE', 'هاتف محمول'], ['TABLETTE', 'لوحة إلكترونية'], ['CHARGEUR', 'شاحن'], ['CÂBLE USB', 'كابل USB'], ['ÉCOUTEURS', 'سماعات'], ['ROUTEUR WIFI', 'راوتر واي فاي'], ['CAMÉRA DE SURVEILLANCE', 'كاميرا مراقبة'], ['ONDULEUR', 'مُنظّم طاقة (UPS)'],
    ['TÉLÉVISEUR', 'تلفاز'], ['RÉCEPTEUR SATELLITE', 'جهاز استقبال'], ['PARABOLE', 'صحن لاقط'], ['HAUT-PARLEUR', 'مكبر صوت'], ['BATTERIE EXTERNE', 'بطارية خارجية'], ['LOGICIEL (licence)', 'برنامج (رخصة)'],
  ] },
  { id: 'appl', n: ['كهرومنزلية', 'Électroménager', 'Home appliances'], items: [
    ['RÉFRIGÉRATEUR', 'ثلاجة'], ['CONGÉLATEUR', 'مجمد'], ['MACHINE À LAVER', 'غسالة ملابس'], ['LAVE-VAISSELLE', 'غسالة صحون'], ['CUISINIÈRE', 'طباخة'], ['FOUR ÉLECTRIQUE', 'فرن كهربائي'], ['MICRO-ONDES', 'ميكروويف'], ['CLIMATISEUR', 'مكيف هواء'],
    ['CHAUFFE-EAU', 'سخان ماء'], ['CHAUFFAGE', 'مدفأة'], ['VENTILATEUR', 'مروحة'], ['ASPIRATEUR', 'مكنسة كهربائية'], ['FER À REPASSER', 'مكواة'], ['MIXEUR', 'خلاط'], ['ROBOT DE CUISINE', 'روبوت مطبخ'], ['BOUILLOIRE', 'غلاية'],
    ['CAFETIÈRE', 'آلة قهوة'], ['GRILLE-PAIN', 'محمصة خبز'], ['HOTTE', 'شفاط'], ['COCOTTE-MINUTE', 'قدر ضغط'],
  ] },
  { id: 'build', n: ['مواد البناء والسباكة والكهرباء', 'Matériaux de construction, plomberie, électricité', 'Building, plumbing, electrical'], items: [
    ['CIMENT (sac 50 Kg)', 'إسمنت (كيس 50 كلغ)'], ['SABLE (m³)', 'رمل (م³)'], ['GRAVIER (m³)', 'حصى (م³)'], ['BRIQUE 12 trous', 'آجر 12 ثقب'], ['FER À BÉTON Ø10', 'حديد بناء Ø10'], ['CARREAU (m²)', 'بلاط (م²)'], ['PEINTURE (seau)', 'طلاء (دلو)'], ['ENDUIT', 'معجون جدران'],
    ['TUYAU PVC', 'أنبوب PVC'], ['ROBINET', 'صنبور'], ['COUDE PVC', 'مرفق PVC'], ['RÉSERVOIR D’EAU', 'خزان ماء'], ['FIL ÉLECTRIQUE 2.5 mm²', 'سلك كهربائي 2.5'], ['DISJONCTEUR', 'قاطع كهربائي'], ['PRISE ÉLECTRIQUE', 'مأخذ كهربائي'], ['INTERRUPTEUR', 'مفتاح كهربائي'], ['LAMPE LED', 'مصباح LED'], ['PORTE EN BOIS', 'باب خشبي'], ['FENÊTRE ALUMINIUM', 'نافذة ألمنيوم'], ['SERRURE', 'قفل'], ['VIS / CLOUS (Kg)', 'براغي / مسامير (كلغ)'],
  ] },
  { id: 'clean', n: ['نظافة ومستلزمات منزلية', 'Hygiène et articles ménagers', 'Cleaning and household'], items: [
    ['DÉTERGENT LESSIVE Kg', 'مسحوق غسيل كلغ'], ['LIQUIDE VAISSELLE', 'سائل صحون'], ['EAU DE JAVEL 1 L', 'ماء جافيل 1 لتر'], ['DÉSINFECTANT', 'مطهر'], ['SAVON', 'صابون'], ['SHAMPOING', 'شامبو'], ['PAPIER HYGIÉNIQUE (pack)', 'ورق صحي (رزمة)'], ['MOUCHOIRS EN PAPIER', 'مناديل ورقية'], ['SERVIETTES', 'مناشف ورقية'],
    ['SACS POUBELLE (rouleau)', 'أكياس قمامة (لفة)'], ['BALAI', 'مكنسة'], ['SERPILLIÈRE', 'ممسحة'], ['SEAU', 'دلو'], ['ÉPONGE', 'إسفنجة'], ['GANTS', 'قفازات'], ['GOBELETS (paquet)', 'أكواب (رزمة)'], ['ASSIETTES JETABLES', 'صحون للاستعمال الواحد'], ['COUVERTS', 'أدوات مائدة'],
  ] },
  { id: 'cloth', n: ['ملابس وأحذية', 'Vêtements et chaussures', 'Clothes and shoes'], items: [
    ['CHEMISE', 'قميص'], ['PANTALON', 'سروال'], ['ROBE', 'فستان'], ['VESTE', 'سترة'], ['MANTEAU', 'معطف'], ['TABLIER', 'مئزر'], ['BLOUSE', 'وزرة'], ['TENUE DE TRAVAIL', 'لباس عمل'], ['T-SHIRT', 'تي شيرت'], ['CHAUSSURES', 'أحذية'], ['CHAUSSURES DE SÉCURITÉ', 'أحذية السلامة'], ['BOTTES', 'جزمة'], ['CASQUETTE', 'قبعة'], ['GANTS DE PROTECTION', 'قفازات الحماية'], ['COUVERTURE', 'غطاء'], ['DRAP', 'غطاء سرير'],
  ] },
  { id: 'auto', n: ['قطع غيار وسيارات', 'Pièces auto et entretien', 'Auto parts and service'], items: [
    ['PNEU', 'عجلة مطاطية'], ['BATTERIE', 'بطارية'], ['HUILE MOTEUR 5 L', 'زيت محرك 5 لتر'], ['FILTRE À HUILE', 'مصفاة زيت'], ['FILTRE À AIR', 'مصفاة هواء'], ['PLAQUETTES DE FREIN', 'فرامل (أقراص)'], ['BOUGIES', 'شمعات'], ['COURROIE', 'سير'], ['AMORTISSEUR', 'ممتص صدمات'], ['LIQUIDE DE REFROIDISSEMENT', 'سائل التبريد'], ['VIDANGE', 'تغيير الزيت'], ['MAIN D’ŒUVRE', 'يد عاملة'], ['LAVAGE', 'غسيل'], ['DIAGNOSTIC', 'تشخيص'],
  ] },
  { id: 'serv', n: ['خدمات وأعمال', 'Services et travaux', 'Services and works'], items: [
    ['MAIN D’ŒUVRE', 'يد عاملة'], ['TRANSPORT', 'نقل'], ['LIVRAISON', 'توصيل'], ['INSTALLATION', 'تركيب'], ['MAINTENANCE', 'صيانة'], ['RÉPARATION', 'إصلاح'], ['ÉTUDE ET CONCEPTION', 'دراسة وتصميم'], ['IMPRESSION', 'طباعة'], ['FORMATION', 'تكوين'], ['LOCATION', 'كراء'], ['HONORAIRES', 'أتعاب'], ['ABONNEMENT MENSUEL', 'اشتراك شهري'], ['TRAVAUX DE PEINTURE', 'أشغال الطلاء'], ['TRAVAUX DE MENUISERIE', 'أشغال النجارة'], ['TRAVAUX DE PLOMBERIE', 'أشغال السباكة'], ['TRAVAUX D’ÉLECTRICITÉ', 'أشغال الكهرباء'],
  ] },
];
