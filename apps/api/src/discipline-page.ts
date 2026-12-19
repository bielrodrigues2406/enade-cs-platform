// A mesma seleção de oficiais do Banco, na mesma leitura. Contamos somente
// versões atuais: uma revisão editorial não herda a letra da versão anterior.
// Treinos de erros já gravam answer_event ao finalizar (reviewErrorsInStudy).
export const disciplinePageSql = (owner: `$${number}`) => `(
  WITH events AS (
    SELECT e.version_id,e.correct,e.answered_at AS at,e.id AS ord,e.option_id
    FROM answer_event e JOIN filtered f ON f.id=e.version_id WHERE e.owner_id=${owner}
    UNION ALL
    SELECT i.version_id,i.option_id=v.correct_option_id,p.finished_at,0,i.option_id
    FROM practice_attempt p JOIN practice_item i ON i.attempt_id=p.id
    JOIN filtered f ON f.id=i.version_id JOIN question_version v ON v.id=f.id
    WHERE p.owner_id=${owner} AND p.state='COMPLETED' AND p.focus IS DISTINCT FROM 'ERRORS' AND i.option_id IS NOT NULL
  ), history AS (
    SELECT DISTINCT ON (version_id) version_id,at,correct,
      first_value(correct) OVER chronological AS first_correct,
      first_value(option_id) OVER chronological AS first_option,option_id AS last_option,
      row_number() OVER chronological AS attempts
    FROM events WINDOW chronological AS (PARTITION BY version_id ORDER BY at,ord)
    ORDER BY version_id,at DESC,ord DESC
  ), study AS (
    SELECT f.id,f.title,f.subject,f.topic,f."familyId" AS family,f.year,f."questionNumber" AS number,
      h.at,h.correct,h.first_correct,h.first_option,h.last_option,h.attempts,NOT h.correct AND h.at <= now()-interval '1 day' AS ready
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
      SELECT s.family,s.year,s.number,s.subject,s.title,s.correct,s.first_correct AS "firstCorrect",
        CASE WHEN s.attempts>1 THEN substr('ABCDE',array_position(opts.ids,s.first_option),1) END AS "firstLetter",
        substr('ABCDE',array_position(opts.ids,s.last_option),1) AS "lastLetter"
      FROM (SELECT * FROM study WHERE at IS NOT NULL ORDER BY at DESC,number,id LIMIT 5) s
      CROSS JOIN LATERAL (
        SELECT array_agg(o.id ORDER BY o.position) AS ids FROM question_option o WHERE o.question_id=s.id
      ) opts ORDER BY s.at DESC,s.number,s.id
    ) r),'[]'::json)
  ) FROM study
)`;
