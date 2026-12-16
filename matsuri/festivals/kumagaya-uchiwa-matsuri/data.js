const FESTIVAL = {
  id: "kumagaya-uchiwa-matsuri",
  name: "熊谷うちわ祭",
  officialName: null,
  prefecture: "埼玉県",
  city: "熊谷市",
  areaTag: "saitama",
  constantInfo: {
    schedulePattern: "毎年7月20日〜22日固定",
    features: {
      hasDashi: true,
      hasMikoshi: null,
      hasDanceOnDashi: null,
      hasParade: true,
      highlightTime: "night",
      hayashiNote: "熊谷囃子。「関東一の祇園」と称され、最終日夜の「曳っ合せ叩き合い」がクライマックス。"
    },
    access: {
      nearestStation: "JR熊谷駅（北口周辺が会場）"
    },
    mapReference: {
      label: "八坂神社",
      pointType: "shrine",
      query: "八坂神社 埼玉県熊谷市鎌倉町44",
      lat: 36.143215,
      lng: 139.381271,geoSource:"gsi",
      mapUrl: "https://www.google.com/maps/search/?api=1&query=八坂神社+埼玉県熊谷市鎌倉町44",
      note: "八坂神社は愛宕神社と合祀されており、熊谷うちわ祭の中心となる神社です。"
    },
    highlightComment: "最終日の夜、山車と屋台が向き合い囃子を競い合う「曳っ合せ叩き合い」が「関東一の祇園」のクライマックス。",
    atmosphereMedia: [
      {
        type: "youtube",
        url: "https://www.youtube.com/watch?v=ADM2GvB0iyk",
        contentId: "ADM2GvB0iyk",
        title: "熊谷うちわ祭　公式記録映像　ロング版｜Official Documentary",
        publisher: "熊谷市観光協会",
        publisherType: "tourism",
        purpose: "festival_atmosphere",
        publishedYear: 2026,
        checkedDate: "2026-07-28"
      }
    ],
    backgroundImage: {
      type: "youtube",
      contentId: "g385qj9O0WA",
      sourceUrl: "https://www.youtube.com/watch?v=g385qj9O0WA",
      publisher: "祭のきせき（MatsuriNoKiseki）",
      publisherType: "individual",
      checkedDate: "2026-07-29",
      note: "夕方の山車巡行と曳き手が鮮明でサムネイルに文字オーバーレイがない。動画自体は約104分の通し記録でatmosphereMediaの採用基準（長尺記録は不採用）を満たさないため、atmosphereMediaには追加せず背景素材としてのみ採用した。"
    },
    confirmation: {
      verified: true,
      confirmedDate: "2026-07-28",
      sources: ["https://uchiwamatsuri.com/", "https://www.city.kumagaya.lg.jp/kanko/matsuri/kumagayautiwamaturi/index.html"]
    }
  },
  yearlyInfo: [
    {
      year: 2026,
      eventStatus: "ended",
      dates: ["2026-07-20", "2026-07-21", "2026-07-22"],
      access: {
        hasParking: true,
        parkingNote: "熊谷市役所・熊谷地方庁舎・八木橋第1/第4駐車場・イオン駐車場等が無料開放されるが、大変な混雑が予想される。公共交通機関を推奨。"
      },
      confirmation: {
        confirmedDate: "2026-07-28",
        sources: ["https://www.city.kumagaya.lg.jp/kanko/matsuri/kumagayautiwamaturi/index.html"],
        note: "毎年7月20〜22日固定という恒常パターンによる確認。"
      }
    }
  ]
};
