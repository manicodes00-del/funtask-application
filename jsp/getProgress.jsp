<%@ page contentType="application/json; charset=UTF-8" pageEncoding="UTF-8" %>
<%@ include file="WEB-INF/DatabaseConfig.jspf" %>
<%
  response.setHeader("Access-Control-Allow-Origin", "*");
  boolean success = false;
  String message = "";
  int currentLevel = 0;
  String playerName = request.getParameter("player_name");
  String mode = request.getParameter("mode");

  try {
    if (playerName == null || playerName.trim().isEmpty()) {
      message = "player_name required";
    } else {
      playerName = playerName.trim();
      if (mode == null || (!mode.equals("basic") && !mode.equals("advanced"))) {
        mode = "basic";
      }

      Connection conn = LoveQuestDB.getConnection(application);
      PreparedStatement ps = conn.prepareStatement(
        "SELECT current_level FROM player_progress WHERE player_name = ? AND mode = ? LIMIT 1"
      );
      ps.setString(1, playerName);
      ps.setString(2, mode);
      ResultSet rs = ps.executeQuery();
      if (rs.next()) currentLevel = rs.getInt(1);
      rs.close();
      ps.close();
      conn.close();
      success = true;
      message = "ok";
    }
  } catch (Exception e) {
    message = e.getMessage();
    response.setStatus(500);
  }
%>
{
  "success": <%= success %>,
  "message": "<%= LoveQuestDB.jsonEscape(message) %>",
  "backend": "jsp",
  "player_name": "<%= LoveQuestDB.jsonEscape(playerName != null ? playerName : "") %>",
  "mode": "<%= LoveQuestDB.jsonEscape(mode != null ? mode : "basic") %>",
  "current_level": <%= currentLevel %>
}
