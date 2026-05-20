const LoveQuestConfig = {
  whatsappPhone: "919811093915",
  whatsappDisplay: "9811093915",
  playerNameKey: "lovequest_player",
  basicProgressKey: "lovequest_basic_level",
  advancedProgressKey: "lovequest_advanced_level",
  basicLevelCount: 5,
  advancedLevelCount: 5,

  /* Database connectivity — set apiBase when using XAMPP/Tomcat */
  databaseEnabled: true,
  defaultBackend: "php",
  apiBase: "",

  php: {
    saveUrl: "php/api/save_submission.php",
    progressUrl: "php/api/get_progress.php",
    exportXmlUrl: "php/api/export_xml.php",
    initUrl: "php/init_db.php"
  },

  jsp: {
    saveUrl: "jsp/saveSubmission.jsp",
    progressUrl: "jsp/getProgress.jsp",
    exportXmlUrl: "jsp/exportXml.jsp"
  }
};
