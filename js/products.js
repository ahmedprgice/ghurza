/* The catalogue. Edit names, prices and texts here; `en` holds the English version. */
const PRODUCTS = [
  { id: 'olive-bag', art: 'tote', type: 'شنط', name: 'شنطة الزيتونة', price: 320, desc: 'شنطة كتف واسعة، على وجهها شجرة زيتون كاملة وعلى جوانبها أغصان. المقابض حبل مجدول بنفس الخيط.', facts: { القماش: 'قنّب ثقيل', الخيط: 'حرير وقطن', المقاس: '38 × 40 سم', العناية: 'غسيل يدوي بارد' },
    en: { name: 'Olive bag', desc: 'A roomy shoulder bag with a whole olive tree on the front and branches up the sides. The handles are cord twisted from the same thread.', facts: ['Heavy hemp', 'Silk and cotton', '38 × 40 cm', 'Cold hand wash'] } },
  { id: 'branch-thobe', art: 'thobe', type: 'أثواب', name: 'ثوب الأغصان', price: 1450, sizes: ['S', 'M', 'L', 'XL'], desc: 'قصّة مستقيمة بأكمام ضيّقة. أغصان زيتون تطلع من الذيل للصدر، وبستان كامل يلفّ أسفل الثوب.', facts: { القماش: 'كتّان غامق', الخيط: 'حرير', الزخارف: 'غصن الزيتون، شجرة الزيتون، النجمة', العناية: 'غسيل يدوي بارد' },
    en: { name: 'Branch thobe', desc: 'A straight cut with slim sleeves. Olive branches climb from hem to chest, and a whole grove runs round the bottom.', facts: ['Dark linen', 'Silk', 'Olive branch, olive tree, star', 'Cold hand wash'] } },
  { id: 'star-shawl', art: 'shawl', type: 'شالات وأحزمة', name: 'شال النجمة', price: 420, desc: 'نجمة كبيرة في الوسط، وإطار من الحُجُب، وشراشيب من نفس خيط التطريز.', facts: { القماش: 'صوف خفيف', الخيط: 'حرير', المقاس: '70 × 180 سم', العناية: 'تنظيف جاف' },
    en: { name: 'Star shawl', desc: 'One large star in the centre, a border of amulets, and a fringe in the same thread.', facts: ['Light wool', 'Silk', '70 × 180 cm', 'Dry clean'] } },
  { id: 'cypress-clutch', art: 'clutch', type: 'شنط', name: 'شنطة السرو', price: 380, desc: 'شنطة يد بإطار معدني ذهبي وسلسلة، مطرّزة بصفّين من السرو حول نجمة.', facts: { القماش: 'كتّان مبطّن', الخيط: 'حرير', المقاس: '24 × 14 سم', العناية: 'مسح بقطعة رطبة' },
    en: { name: 'Cypress clutch', desc: 'A gold-framed clutch on a chain, with cypress trees standing either side of a star.', facts: ['Lined linen', 'Silk', '24 × 14 cm', 'Wipe with a damp cloth'] } },
  { id: 'four-stars', art: 'cushion', type: 'بيت', name: 'مخدّة الأربع نجوم', price: 190, desc: 'أربع نجوم حول حجاب، وشرّابة على كل زاوية. الحشوة موجودة معها.', facts: { القماش: 'كتّان', الخيط: 'حرير', المقاس: '45 × 45 سم', العناية: 'الغطاء بسحّاب، غسيل يدوي' },
    en: { name: 'Four-star cushion', desc: 'Four stars around an amulet, with a tassel on every corner. Filling included.', facts: ['Linen', 'Silk', '45 × 45 cm', 'Zipped cover, hand wash'] } },
  { id: 'star-belt', art: 'belt', type: 'شالات وأحزمة', name: 'حزام النجوم', price: 160, desc: 'شريط نجوم متواصل بطول الحزام، ينربط على الثوب أو على جينز.', facts: { القماش: 'قطن مزدوج', الخيط: 'حرير', المقاس: '8 × 220 سم', العناية: 'غسيل يدوي بارد' },
    en: { name: 'Star belt', desc: 'An unbroken ribbon of stars. Tie it over the thobe, or over jeans.', facts: ['Double cotton', 'Silk', '8 × 220 cm', 'Cold hand wash'] } },
  { id: 'cypress-runner', art: 'runner', type: 'بيت', name: 'مفرش السرو', price: 340, desc: 'مفرش طاولة طويل، يتبدّل فيه السرو والنجمة من أوله لآخره.', facts: { القماش: 'كتّان ثقيل', الخيط: 'حرير وقطن', المقاس: '40 × 160 سم', العناية: 'غسيل يدوي بارد' },
    en: { name: 'Cypress table runner', desc: 'A long table runner where cypress and star take turns from one end to the other.', facts: ['Heavy linen', 'Silk and cotton', '40 × 160 cm', 'Cold hand wash'] } },
  { id: 'star-hoop', art: 'hoop', type: 'بيت', name: 'طارة النجمة', price: 145, desc: 'نجمة مشدودة على طارة خشب، جاهزة للتعليق على الحيط.', facts: { القماش: 'كتّان', الخيط: 'حرير', المقاس: 'قطر 26 سم', العناية: 'نفض الغبار بفرشاة ناعمة' },
    en: { name: 'Star hoop', desc: 'A star stretched on a wooden hoop, ready to hang on the wall.', facts: ['Linen', 'Silk', '26 cm across', 'Dust with a soft brush'] } },
  { id: 'amulet-purse', art: 'purse', type: 'شنط', name: 'جزدان الحجاب', price: 210, desc: 'جزدان صغير بحزام طويل، عليه حجاب واحد كبير وغطاء بزر.', facts: { القماش: 'كتّان مبطّن', الخيط: 'حرير', المقاس: '18 × 20 سم', العناية: 'مسح بقطعة رطبة' },
    en: { name: 'Amulet purse', desc: 'A small crossbody purse with one large amulet and a buttoned flap.', facts: ['Lined linen', 'Silk', '18 × 20 cm', 'Wipe with a damp cloth'] } },
  { id: 'olive-notebook', art: 'notebook', type: 'هدايا', name: 'دفتر الأغصان', price: 95, desc: 'دفتر بغلاف قماش مطرّز بثلاثة أغصان زيتون، والغلاف يتركّب على دفتر جديد لما يخلص.', facts: { القماش: 'كتّان', الخيط: 'قطن', المقاس: 'A5، 160 صفحة', العناية: 'مسح بقطعة رطبة' },
    en: { name: 'Branch notebook', desc: 'A cloth-covered notebook with three olive branches. The cover moves to a new notebook when this one is full.', facts: ['Linen', 'Cotton', 'A5, 160 pages', 'Wipe with a damp cloth'] } },
  { id: 'coaster-set', art: 'coasters', type: 'هدايا', name: 'طقم قواعد الكاسات', price: 85, desc: 'أربع قواعد، على كل واحدة زخرفة: نجمة وسرو وحجاب وغصن زيتون.', facts: { القماش: 'كتّان مبطّن', الخيط: 'قطن', المقاس: '4 قطع، 11 × 11 سم', العناية: 'غسيل يدوي بارد' },
    en: { name: 'Coaster set', desc: 'Four coasters, one motif each: star, cypress, amulet and olive branch.', facts: ['Backed linen', 'Cotton', '4 pieces, 11 × 11 cm', 'Cold hand wash'] } },
  { id: 'bookmarks', art: 'bookmarks', type: 'هدايا', name: 'فواصل كتب', price: 45, desc: 'ثلاث فواصل مطرّزة وبشراشيب، من بواقي خيوط الأثواب.', facts: { القماش: 'كتّان', الخيط: 'حرير', المقاس: '3 قطع، 4 × 18 سم', العناية: 'لا تُغسل' },
    en: { name: 'Bookmarks', desc: 'Three tasselled bookmarks, stitched with thread left over from the thobes.', facts: ['Linen', 'Silk', '3 pieces, 4 × 18 cm', 'Do not wash'] } },
];
const MOTIFS = [
  { id: 'star', name: 'النجمة', text: 'ثماني رؤوس، ومعروفة باسم نجمة بيت لحم. تلاقيها على صدر الثوب والشال.', en: ['Star', 'Eight points, known as the Star of Bethlehem. Find it on the thobe and the shawl.'] },
  { id: 'cypress', name: 'السرو', text: 'شجرة خضرا طول السنة. تلاقيها على المفرش وشنطة اليد.', en: ['Cypress', 'A tree that stays green all year. Find it on the table runner and the clutch.'] },
  { id: 'diamond', name: 'الحجاب', text: 'معيّن داخل معيّن، يتطرّز على الصدر ليحمي صاحبته.', en: ['Amulet', 'A diamond inside a diamond, stitched on the chest to protect the wearer.'] },
  { id: 'branch', name: 'غصن الزيتون', text: 'ورق متقابل وحبّات بينه. يمشي مع الثوب من الذيل للصدر.', en: ['Olive branch', 'Paired leaves with olives between them. It runs up the thobe from hem to chest.'] },
];
const AREAS = [{ id: 'wb', name: 'الضفة الغربية', fee: 20 }, { id: 'jer', name: 'القدس', fee: 30 }, { id: 'in', name: 'الداخل', fee: 60 }];
const GIFT = 15;
// design your own: which products can carry a design, and what it adds to the price
const CUSTOM = { fee: 60, pieces: [{ id: 'olive-bag', name: 'شنطة', en: 'Bag' }, { id: 'four-stars', name: 'مخدّة', en: 'Cushion' }, { id: 'branch-thobe', name: 'ثوب', en: 'Thobe' }] };
