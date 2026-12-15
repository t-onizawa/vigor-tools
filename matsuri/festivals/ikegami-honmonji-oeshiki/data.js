const FESTIVAL = {
  id: "ikegami-honmonji-oeshiki",
  name: "池上本門寺 お会式",
  officialName: "宗祖日蓮聖人御報恩御会式法要",
  prefecture: "東京都",
  city: "大田区",
  areaTag: "tokyo",
  constantInfo: {
    schedulePattern: "毎年10月11日〜13日（万灯練供養は12日）",
    features: {
      hasDashi: "n/a", hasMikoshi: "n/a", hasDanceOnDashi: "n/a", hasParade: "n/a", highlightTime: "night",
      hayashiNote: "寺院の報恩法要。纏、団扇太鼓、鉦、笛とともに万灯が池上の町を進む万灯練供養を行う。"
    },
    access: { nearestStation: "東急池上線 池上駅" },
    mapReference: {
      label: "池上本門寺",
      lat: 35.578902,
      lng: 139.705196,
      geoSource: "osm",
      pointType: "main_venue",
      query: "池上本門寺",
      mapUrl: "https://www.google.com/maps/search/?api=1&query=池上本門寺",
      note: "万灯練供養の到着地で法要会場となる池上本門寺を基準地点とした。"
    },
    highlightComment: "百数十講中・約3千人の万灯練供養が、池上徳持会館から本門寺まで約2kmを練り歩く。",
    atmosphereMedia: [],
    backgroundImage: {
      type: "youtube",
      contentId: "2JDJFhwWnYI",
      sourceUrl: "https://www.youtube.com/watch?v=2JDJFhwWnYI",
      publisher: "日蓮宗大本山池上本門寺公式チャンネル",
      publisherType: "official",
      checkedDate: "2026-08-01"
    },
    confirmation: { verified: true, confirmedDate: "2026-07-31", sources: ["https://honmonji.jp/oeshiki/", "https://www.honmonji.jp/outline/gyoji.html"] }
  },
  yearlyInfo: [{
    year: 2026, eventStatus: "ended", dates: ["2026-10-11", "2026-10-12", "2026-10-13"],
    access: { hasParking: false, parkingNote: "池上本門寺・池上駅周辺で交通規制。公共交通機関を利用。" },
    confirmation: { confirmedDate: "2026-09-07", sources: ["https://honmonji.jp/news/schedule.html"], note: "池上本門寺公式の2026年9月更新で、第745遠忌報恩お会式を10月11日〜13日に行うことと各日の法要時刻を確認。" }
  }]
};
