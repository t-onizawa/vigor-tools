const FESTIVAL = {
  id: "chichibu-yomatsuri",
  name: "秩父夜祭",
  officialName: "秩父神社例大祭",
  prefecture: "埼玉県",
  city: "秩父市",
  areaTag: "saitama",
  constantInfo: {
    commonsPhoto: {"file": "ChichibuFes1.jpg", "page": "https://commons.wikimedia.org/wiki/File:ChichibuFes1.jpg", "artist": "ちちびあん", "license": "CC BY-SA 4.0", "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0", "thumb": "https://thumb.wikimedia.org/wikipedia/commons/thumb/b/b9/ChichibuFes1.jpg/960px-ChichibuFes1.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail", "width": 4608, "height": 3456, "article": "秩父夜祭", "checked": "2026-12-15"},
    schedulePattern: "毎年12月2日（宵宮）・3日（大祭）固定",
    features: {
      hasDashi: true,
      hasMikoshi: true,
      hasDanceOnDashi: true,
      hasParade: true,
      highlightTime: "night",
      hayashiNote: "秩父屋台囃子。大太鼓1・小太鼓3〜4・鉦1・笛1で構成され、屋台後方の下座（楽屋）に太鼓奏者が乗り込み、座ったまま打つ「座位打ち」という珍しいスタイルで演奏する。曳行中は大太鼓、方向転換（ギリ廻し）時には小太鼓のみによる「玉入れ」という特殊な演奏を行う。"
    },
    access: {
      nearestStation: "秩父鉄道 秩父駅（徒歩約3分）／西武秩父線 西武秩父駅（徒歩約15分）"
    },
    mapReference: {
      label: "秩父神社",
      lat: 35.99769,
      lng: 139.084144,
      geoSource: "osm",
      pointType: "shrine",
      query: "秩父神社 埼玉県秩父市番場町1-3",
      mapUrl: "https://www.google.com/maps/search/?api=1&query=秩父神社+埼玉県秩父市番場町1-3",
      note: "秩父神社は例大祭の中心となる神社です。屋台の曳行・団子坂の曳き上げは秩父市街地一帯で行われます。"
    },
    mikoshiHighlight: {
      summary: "御神幸行列が御旅所に到着すると、亀の子石の背に大幣束が立てられ、神輿が安置される。",
      viewingSpot: null,
      timings: [],
      sources: [
        "https://www.chichibu-matsuri.jp/yomatsuri/"
      ],
      confirmedOn: "2026-11-09"
    },
    highlightComment: "最大20tの屋台が「団子坂」と呼ばれる急坂を曳き上げられる。",
    atmosphereMedia: [{
      type: "youtube",
      url: "https://www.youtube.com/watch?v=Hk3eNzg1Sls",
      contentId: "Hk3eNzg1Sls",
      title: "秩父夜祭【埼玉県公式観光動画】",
      publisher: "ChokotabiSaitama",
      publisherType: "tourism",
      purpose: "festival_atmosphere",
      publishedYear: 2011,
      checkedDate: "2026-08-01"
    }],
    backgroundImage: {
      type: "youtube",
      contentId: "Hk3eNzg1Sls",
      sourceUrl: "https://www.youtube.com/watch?v=Hk3eNzg1Sls",
      publisher: "ChokotabiSaitama",
      publisherType: "tourism",
      checkedDate: "2026-08-01"
    },
    confirmation: {
      verified: true,
      confirmedDate: "2026-07-28",
      sources: [
        "https://navi.city.chichibu.lg.jp/p_festival/1030/",
        "https://www.chichibuji.gr.jp/event/yomatsuri/",
        "https://www.chichibu-matsuri.jp/yomatsuri/"
      ]
    }
  },
  yearlyInfo: [
    {
      year: 2026,
      eventStatus: "ended",
      dates: ["2026-12-02", "2026-12-03"],
      schedule: [
        {
          date: "2026-12-02",
          dayLabel: "宵宮",
          items: [
            { time: "19:00〜20:00", label: "花火（単発花火・スターマイン 約500発）" }
          ]
        },
        {
          date: "2026-12-03",
          dayLabel: "本祭",
          items: [
            { time: "19:30〜21:55", label: "花火大会（約4,000発）" }
          ]
        }
      ],
      access: {
        hasParking: true,
        parkingNote: "臨時駐車場はP1〜P8が設けられ、秩父市公式の交通案内図で発表されている（有料）。12月3日の交通規制は、秩父神社周辺10:00〜22:00、羊山公園方面13:00〜22:30、御旅所・団子坂17:30〜22:30頃、西武秩父駅近く19:00〜22:00。秩父鉄道は山車の通過に伴い、秩父駅〜影森駅間が19:30頃〜22:30頃運休（特別ダイヤ）。当日は混雑するため、公共交通機関の利用が案内されている。"
      },
      confirmation: {
        confirmedDate: "2026-12-01",
        sources: [
          "https://navi.city.chichibu.lg.jp/info/2026/10/31171/",
          "https://www.chichibuji.gr.jp/event/yomatsuri/"
        ],
        note: "秩父観光なび（秩父市公式）「令和8年『秩父夜祭』について」（2026年12月1日更新）で、宵宮12月2日・本祭12月3日、臨時駐車場P1〜P8、花火の日時・発数、秩父鉄道の運休時間を確認。交通規制の時間帯は秩父市公式の交通案内で確認。"
      }
    }
  ]
};
