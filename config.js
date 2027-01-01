window.atlasConfig = {
  name: 'Singapore', data: window.chargeData, bounds:[103.603,1.214,104.022,1.486],
  gridOrigin:[103.60,1.20], gridKm:1, breaks:[5,15,30,60],
  models:[
    ['All public connectors',['T2','CCS2','CHAdeMO']],
    ['International reference',['T2','CCS2']],
    ['BYD Atto 3 EVO',['T2','CCS2']],
    ['BYD M6',['T2','CCS2']],
    ['BYD Sealion 7 Premium',['T2','CCS2']],
    ['Tesla Model 3 RWD 110',['T2','CCS2']],
    ['Tesla Model Y RWD 110',['T2','CCS2']]
  ],
  source:'LTA DataMall EV Charging Points Batch',sourceURL:'https://datamall.lta.gov.sg/content/datamall/en/dynamic-data.html',
  offline:'singapore.svg',offlineBounds:[103.61,1.221,104.01,1.465]
};