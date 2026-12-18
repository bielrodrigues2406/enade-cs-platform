// A mesma seleção de oficiais do Banco, na mesma leitura. Contamos somente
// versões atuais: uma revisão editorial não herda a letra da versão anterior.
export const disciplinePageSql = `(
  WITH events AS (
    SELECT e.version_id,e.correct,e.answered_at AS at,e.id AS ord
    FROM answer_event e JOIN filtered f ON f.id=e.version_id WHERE e.owner_id=$1
    UNION ALL
    SELECT i.version_id,i.option_id=v.correct_option_id,p.finished_at,0
    FROM practice_attempt p JOIN practice_item i ON i.attempt_id=p.id
    JOIN filtered f ON f.id=i.version_id JOIN question_version v ON v.id=f.id
    WHERE p.owner_id=$1 AND p.state='COMPLETED' AND i.option_id IS NOT NULL
  ), history AS (
    SELECT DISTINCT ON (version_id) version_id,at,correct,
      first_value(correct) OVER (PARTITION BY version_id ORDER BY at,ord) AS first_correct
    FROM events ORDER BY version_id,at DESC,ord DESC
  ), study AS (
    SELECT f.id,f.title,f.subject,f.topic,f."familyId" AS family,f.year,f."questionNumber" AS number,
      h.at,h.correct,h.first_correct,NOT h.correct AND h.at <= now()-interval '1 day' AS ready
    FROM filtered f LEFT JOIN history h ON h.version_id=f.id
  ), counts AS (
    SELECT f.topic AS area,f."familyId" AS family,t.id AS track,f.year,
      count(*)::int AS count,count(DISTINCT f."editionId")::int AS editions
    FROM filtered f JOIN source_document s ON s.id=f."editionId"
    JOIN exam_track t ON t.exam_family_id=s.exam_family_id AND t.course_slug=s.course_slug
    GROUP BY 1,2,3,4
  )
  SELECT json_build_object(
    'distribution',(SELECT json_agg(c ORDER BY c.year DESC,c.family,c.area) FROM counts c),
    'recurring',(SELECT row_to_json(r) FROM (
      SELECT subject,count(*)::int AS count,count(DISTINCT "editionId")::int AS editions
      FROM filtered WHERE subject<>topic AND length(subject) BETWEEN 1 AND 80
      GROUP BY subject HAVING count(DISTINCT "editionId")>1
      ORDER BY editions DESC,count DESC,subject LIMIT 1
    ) r),
    'editions',(SELECT count(DISTINCT "editionId") FROM filtered),
    'covers',(SELECT json_agg(e.id ORDER BY e.turn,e.year DESC,e.id) FROM (
      SELECT "editionId" AS id,year,row_number() OVER (PARTITION BY "familyId" ORDER BY year DESC,"editionId") AS turn
      FROM filtered GROUP BY "familyId","editionId",year
    ) e),
    'answered',count(at),'firstCorrect',count(*) FILTER (WHERE first_correct),
    'correct',count(*) FILTER (WHERE correct),'ready',count(*) FILTER (WHERE ready),
    'nextReview',min(at) FILTER (WHERE NOT correct AND NOT ready) + interval '1 day',
    'next',(SELECT row_to_json(n) FROM (
      SELECT id,subject,title,topic,family,year,number,at IS NOT NULL AS retry
      FROM study WHERE ready OR at IS NULL
      ORDER BY ready DESC NULLS LAST,at,year DESC,number,id LIMIT 1
    ) n),
    'recent',coalesce((SELECT json_agg(r) FROM (
      SELECT family,year,number,subject,title,correct,first_correct AS "firstCorrect"
      FROM study WHERE at IS NOT NULL ORDER BY at DESC,number,id LIMIT 5
    ) r),'[]'::json)
  ) FROM study
)`;
