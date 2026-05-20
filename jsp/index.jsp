<%@ page contentType="text/html; charset=UTF-8" %>
<!DOCTYPE html>
<html>
<head>
  <title>LoveQuest JSP Backend</title>
  <style>
    body { font-family: Poppins, sans-serif; background: #2d1b4e; color: #fff; padding: 40px; }
    a { color: #ffd166; }
    code { background: rgba(255,255,255,0.15); padding: 2px 8px; border-radius: 6px; }
  </style>
</head>
<body>
  <h1>💖 LoveQuest JSP API</h1>
  <p>Database config: <code>config/database.xml</code></p>
  <ul>
    <li><a href="saveSubmission.jsp">saveSubmission.jsp</a> — POST answers</li>
    <li><a href="getProgress.jsp?player_name=Test&mode=basic">getProgress.jsp</a> — GET progress</li>
    <li><a href="exportXml.jsp">exportXml.jsp</a> — XML export</li>
  </ul>
  <p><a href="../index.html">← Back to App</a></p>
</body>
</html>
