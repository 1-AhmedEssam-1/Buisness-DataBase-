-- Run once in the same database as the application, before the first cloud deployment.
-- This adds application infrastructure only; the supplied milestone SQL is unchanged.
IF OBJECT_ID(N'dbo.WebSessions', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.WebSessions (
        session_hash CHAR(64) NOT NULL PRIMARY KEY,
        session_data NVARCHAR(MAX) NOT NULL,
        expires_at DATETIME2(3) NOT NULL
    );
    CREATE INDEX IX_WebSessions_Expiry ON dbo.WebSessions(expires_at);
END;
GO

SELECT * FROM dbo.WebSessions;

SELECT DB_NAME() AS CurrentDatabase;


SELECT name
FROM sys.tables
WHERE name = 'WebSessions';