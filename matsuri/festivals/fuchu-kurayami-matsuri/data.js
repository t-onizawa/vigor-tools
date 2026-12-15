const FESTIVAL = {
  id: "fuchu-kurayami-matsuri",
  name: "府中くらやみ祭",
  officialName: "大國魂神社例大祭",
  prefecture: "東京都",
  city: "府中市",
  areaTag: "tokyo",
  constantInfo: {
    schedulePattern: "毎年4月30日〜5月6日固定",
    features: {
      hasDashi: true,
      hasMikoshi: true,
      hasDanceOnDashi: null,
      hasParade: true,
      highlightTime: "both",
      hayashiNote: null
    },
    access: {
      nearestStation: "京王線 府中駅（徒歩約5分）／JR武蔵野線・南武線 府中本町駅（徒歩約5分）"
    },
    mapReference: {
      label: "大國魂神社",
      lat: 35.667536,
      lng: 139.478952,
      geoSource: "osm",
      pointType: "shrine",
      query: "大國魂神社 東京都府中市宮町3-1",
      mapUrl: "https://www.google.com/maps/search/?api=1&query=大國魂神社+東京都府中市宮町3-1",
      note: "大國魂神社は府中くらやみ祭の中心となる神社です。"
    },
    mikoshiHighlight: {
      summary: "祭の最大の見どころは、花火の合図で8基の神輿が御旅所へ渡御する「おいで」。",
      viewingSpot: null,
      timings: [
        { year: 2026, date: "2026-05-05", time: "18:00", label: "神輿渡御「おいで」（大國魂神社ほか）" },
        { year: 2026, date: "2026-05-06", time: "4:00", label: "神輿還御（御旅所を出て各町内を巡行し、神社へ戻る）" }
      ],
      sources: [
        "https://www.city.fuchu.tokyo.jp/kanko/event/kurayamimatsuri.html"
      ],
      confirmedOn: "2026-11-09"
    },
    highlightComment: "白丁姿の担ぎ手と大太鼓に先導され、8基の神輿が渡御する「おいで」が最大の見どころ。",
    atmosphereMedia: [
      {
        type: "youtube",
        url: "https://www.youtube.com/watch?v=SjlFwoYpenw",
        contentId: "SjlFwoYpenw",
        title: "【くらやみ祭 まるわかりガイド】#1 くらやみ祭って？編 《5月4・5日 LIVE配信!!》",
        publisher: "J:COMチャンネル・J:テレ",
        publisherType: "local_media",
        purpose: "festival_atmosphere",
        publishedYear: 2025,
        checkedDate: "2026-07-29"
      }
    ],
    confirmation: {
      verified: true,
      confirmedDate: "2026-07-28",
      sources: [
        "https://www.ookunitamajinja.or.jp/matsuri/5-kurayami.php",
        "https://www.city.fuchu.tokyo.jp/kanko/event/kurayamimatsuri.html"
      ]
    }
  },
  yearlyInfo: [
    {
      year: 2026,
      eventStatus: "ended",
      dates: ["2026-04-30", "2026-05-01", "2026-05-02", "2026-05-03", "2026-05-04", "2026-05-05", "2026-05-06"],
      access: {
        hasParking: false,
        parkingNote: "府中市公式サイトに「くらやみ祭に伴う臨時駐車場はありませんので、ご注意ください」と明記。"
      },
      confirmation: {
        confirmedDate: "2026-07-28",
        sources: ["https://www.city.fuchu.tokyo.jp/kanko/event/kurayamimatsuri.html"],
        note: "毎年4月30日〜5月6日固定という恒常パターンによる確認。5月4日に山車行列、5月5日18時〜21時に神輿渡御「おいで」が最大の見どころ。"
      }
    }
  ]
};
