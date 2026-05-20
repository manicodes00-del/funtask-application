<%@ page contentType="application/json; charset=UTF-8" pageEncoding="UTF-8"
    import="jakarta.servlet.http.Part" %>
<%@ include file="WEB-INF/DatabaseConfig.jspf" %>
<%
  response.setHeader("Access-Control-Allow-Origin", "*");
  response.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");

  if ("OPTIONS".equalsIgnoreCase(request.getMethod())) {
    response.setStatus(204);
    return;
  }

  boolean success = false;
  String message = "";
  int submissionId = 0;

  Connection conn = null;
  try {
    if (!"POST".equalsIgnoreCase(request.getMethod())) {
      message = "POST required";
    } else {
      String playerName = request.getParameter("player_name");
      String mode = request.getParameter("mode");
      String levelTitle = request.getParameter("level_title");
      int levelNum = Integer.parseInt(request.getParameter("level"));

      if (playerName == null || playerName.trim().isEmpty() || levelNum < 1) {
        message = "player_name and level required";
      } else {
        playerName = playerName.trim();
        if (mode == null || (!mode.equals("basic") && !mode.equals("advanced"))) {
          mode = "basic";
        }

        String[] questions = request.getParameterValues("questions");
        String[] types = request.getParameterValues("types");
        String[] textAnswers = request.getParameterValues("text_answers");

        if (questions == null || questions.length == 0) {
          message = "No questions submitted";
        } else {
          conn = LoveQuestDB.getConnection(application);
          conn.setAutoCommit(false);
          String uploadDir = LoveQuestDB.getUploadFolder(application);

          PreparedStatement psPlayer = conn.prepareStatement(
            "INSERT INTO players (player_name) VALUES (?) ON DUPLICATE KEY UPDATE player_name = player_name"
          );
          psPlayer.setString(1, playerName);
          psPlayer.executeUpdate();
          psPlayer.close();

          PreparedStatement psSub = conn.prepareStatement(
            "INSERT INTO submissions (player_name, mode, level_num, level_title) VALUES (?,?,?,?)",
            Statement.RETURN_GENERATED_KEYS
          );
          psSub.setString(1, playerName);
          psSub.setString(2, mode);
          psSub.setInt(3, levelNum);
          psSub.setString(4, levelTitle != null ? levelTitle : "");
          psSub.executeUpdate();
          ResultSet keys = psSub.getGeneratedKeys();
          if (keys.next()) submissionId = keys.getInt(1);
          keys.close();
          psSub.close();

          PreparedStatement psAns = conn.prepareStatement(
            "INSERT INTO answers (submission_id, question_index, question_text, answer_type, answer_text, file_path, file_name) VALUES (?,?,?,?,?,?,?)"
          );

          for (int i = 0; i < questions.length; i++) {
            String type = (types != null && i < types.length) ? types[i] : "text";
            String answerText = null;
            String filePath = null;
            String fileName = null;

            if ("text".equals(type)) {
              answerText = (textAnswers != null && i < textAnswers.length) ? textAnswers[i].trim() : "";
              if (answerText.isEmpty()) {
                throw new Exception("Empty text answer for question " + (i + 1));
              }
            } else {
              Part filePart = request.getPart("file_" + i);
              if (filePart == null || filePart.getSize() == 0) {
                throw new Exception("Missing file for question " + (i + 1));
              }
              fileName = filePart.getSubmittedFileName();
              String ext = "";
              int dot = fileName.lastIndexOf('.');
              if (dot > 0) ext = fileName.substring(dot);
              String newName = mode + "_L" + levelNum + "_Q" + i + "_" + System.currentTimeMillis() + ext;
              File dest = new File(uploadDir, newName);
              try (InputStream in = filePart.getInputStream();
                   FileOutputStream out = new FileOutputStream(dest)) {
                byte[] buf = new byte[8192];
                int len;
                while ((len = in.read(buf)) > 0) out.write(buf, 0, len);
              }
              filePath = "uploads/" + newName;
            }

            psAns.setInt(1, submissionId);
            psAns.setInt(2, i);
            psAns.setString(3, questions[i]);
            psAns.setString(4, type);
            psAns.setString(5, answerText);
            psAns.setString(6, filePath);
            psAns.setString(7, fileName);
            psAns.executeUpdate();
          }
          psAns.close();

          PreparedStatement psProg = conn.prepareStatement(
            "INSERT INTO player_progress (player_name, mode, current_level) VALUES (?,?,?) " +
            "ON DUPLICATE KEY UPDATE current_level = GREATEST(current_level, VALUES(current_level)), updated_at = CURRENT_TIMESTAMP"
          );
          psProg.setString(1, playerName);
          psProg.setString(2, mode);
          psProg.setInt(3, levelNum);
          psProg.executeUpdate();
          psProg.close();

          conn.commit();
          success = true;
          message = "Saved to database successfully";
        }
      }
    }
  } catch (Exception e) {
    if (conn != null) try { conn.rollback(); } catch (Exception ex) {}
    message = e.getMessage();
    response.setStatus(500);
  } finally {
    if (conn != null) try { conn.close(); } catch (Exception ex) {}
  }
%>
{
  "success": <%= success %>,
  "message": "<%= LoveQuestDB.jsonEscape(message) %>",
  "backend": "jsp",
  "submission_id": <%= submissionId %>
}
