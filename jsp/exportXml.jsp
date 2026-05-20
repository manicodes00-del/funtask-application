<%@ page contentType="application/xml; charset=UTF-8" pageEncoding="UTF-8" %>
<%@ include file="WEB-INF/DatabaseConfig.jspf" %>
<%
  String playerFilter = request.getParameter("player_name");
  StringBuilder xml = new StringBuilder();
  xml.append("<?xml version=\"1.0\" encoding=\"UTF-8\"?>\n");
  xml.append("<lovequest_export generated=\"").append(new java.util.Date().toInstant()).append("\">\n");

  try {
    Connection conn = LoveQuestDB.getConnection(application);
    String sql = "SELECT * FROM submissions";
    if (playerFilter != null && !playerFilter.trim().isEmpty()) {
      sql += " WHERE player_name = ?";
    }
    sql += " ORDER BY submitted_at DESC";

    PreparedStatement ps = conn.prepareStatement(sql);
    if (playerFilter != null && !playerFilter.trim().isEmpty()) {
      ps.setString(1, playerFilter.trim());
    }
    ResultSet subs = ps.executeQuery();

    PreparedStatement psAns = conn.prepareStatement(
      "SELECT * FROM answers WHERE submission_id = ? ORDER BY question_index"
    );

    while (subs.next()) {
      int subId = subs.getInt("id");
      xml.append("  <submission id=\"").append(subId).append("\">\n");
      xml.append("    <player_name>").append(subs.getString("player_name")).append("</player_name>\n");
      xml.append("    <mode>").append(subs.getString("mode")).append("</mode>\n");
      xml.append("    <level>").append(subs.getInt("level_num")).append("</level>\n");
      xml.append("    <level_title>").append(subs.getString("level_title")).append("</level_title>\n");
      xml.append("    <submitted_at>").append(subs.getTimestamp("submitted_at")).append("</submitted_at>\n");
      xml.append("    <answers>\n");

      psAns.setInt(1, subId);
      ResultSet ans = psAns.executeQuery();
      while (ans.next()) {
        xml.append("      <answer index=\"").append(ans.getInt("question_index")).append("\">\n");
        xml.append("        <question>").append(ans.getString("question_text")).append("</question>\n");
        xml.append("        <type>").append(ans.getString("answer_type")).append("</type>\n");
        if (ans.getString("answer_text") != null) {
          xml.append("        <text>").append(ans.getString("answer_text")).append("</text>\n");
        }
        if (ans.getString("file_path") != null) {
          xml.append("        <file_path>").append(ans.getString("file_path")).append("</file_path>\n");
        }
        xml.append("      </answer>\n");
      }
      ans.close();
      xml.append("    </answers>\n");
      xml.append("  </submission>\n");
    }
    subs.close();
    ps.close();
    conn.close();
  } catch (Exception e) {
    xml.append("  <error>").append(e.getMessage()).append("</error>\n");
  }

  xml.append("</lovequest_export>");
  out.print(xml.toString());
%>
