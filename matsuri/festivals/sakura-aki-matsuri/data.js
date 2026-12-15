const FESTIVAL = {
  id: "sakura-aki-matsuri",
  name: "佐倉の秋祭り",
  officialName: null,
  prefecture: "千葉県",
  city: "佐倉市",
  areaTag: "chiba",
  constantInfo: {
    schedulePattern: "毎年10月第2金・土・日曜日",
    features: {
      hasDashi: true,
      hasMikoshi: true,
      hasDanceOnDashi: null,
      hasParade: true,
      highlightTime: "both",
      hayashiNote: "佐倉囃子（葛西囃子の流れをくむ）。「えっさのこらさのえっさっさ」という佐倉独自の掛け声が特徴。山車・御神酒所（踊り屋台）・神輿あわせて20台以上が3日間練り歩く。"
    },
    access: {
      nearestStation: "京成本線 京成佐倉駅（徒歩9〜15分）"
    },
    mapReference: {
      label: "麻賀多神社",
      lat: 35.719271,
      lng: 140.226822,
      geoSource: "osm",
      pointType: "shrine",
      query: "麻賀多神社 千葉県佐倉市鏑木町933-1",
      mapUrl: "https://www.google.com/maps/search/?api=1&query=麻賀多神社+千葉県佐倉市鏑木町933-1",
      note: "麻賀多神社は佐倉市の総鎮守で、佐倉の秋祭りの中心となる神社です。"
    },
    highlightComment: "「えっさのこらさのえっさっさ」という佐倉独自の掛け声とともに、山車・神輿・御神酒所あわせて20台以上が3日間練り歩く。",
    atmosphereMedia: [],
    backgroundImage: {
      type: "youtube",
      contentId: "s1T92XbdNXc",
      sourceUrl: "https://www.youtube.com/watch?v=s1T92XbdNXc",
      publisher: "祭のきせき（MatsuriNoKiseki）",
      publisherType: "individual",
      checkedDate: "2026-07-29",
      note: "夜の山車巡行が鮮明で文字オーバーレイは「4K」の小さな表記のみ。背景素材としてのみ採用（atmosphereMediaは空配列のまま）。"
    },
    confirmation: {
      verified: true,
      confirmedDate: "2026-07-28",
      sources: [
        "https://www.city.sakura.lg.jp/soshiki/sakuranomiryoku/event_kanko/16470.html",
        "https://maruchiba.jp/event/detail_10869.html"
      ]
    }
  },
  yearlyInfo: [
    {
      year: 2026,
      eventStatus: "ended",
      dates: ["2026-10-09", "2026-10-10", "2026-10-11"],
      access: {
        hasParking: true,
        parkingNote: "麻賀多神社に無料駐車場あり。祭り当日の専用確保は未確認。"
      },
      confirmation: {
        confirmedDate: "2026-08-31",
        sources: ["https://sakuraomikisyo.org/"],
        note: "佐倉御神酒所保存会公式で、2026年10月9日〜11日の開催予定と、ポスター・交通規制図の更新を確認。"
      }
    }
  ]
};
