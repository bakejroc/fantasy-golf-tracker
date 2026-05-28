const ESPN_SCOREBOARD_URL = 'https://site.api.espn.com/apis/site/v2/sports/golf/pga/scoreboard';

export default async (request) => {
  try {
    const requestUrl = new URL(request.url);
    const dates = requestUrl.searchParams.get('dates');
    const espnUrl = dates ? `${ESPN_SCOREBOARD_URL}?dates=${encodeURIComponent(dates)}` : ESPN_SCOREBOARD_URL;

    const response = await fetch(espnUrl, {
      headers: {
        accept: 'application/json',
        'user-agent': 'fantasy-golf-tracker-netlify-function',
      },
    });

    if (!response.ok) {
      return new Response(
        JSON.stringify({
          error: `ESPN returned ${response.status}`,
        }),
        {
          status: response.status,
          headers: { 'content-type': 'application/json' },
        },
      );
    }

    const body = await response.text();
    return new Response(body, {
      status: 200,
      headers: {
        'content-type': 'application/json',
        'cache-control': 'public, max-age=60',
      },
    });
  } catch (error) {
    return new Response(
      JSON.stringify({
        error: error instanceof Error ? error.message : 'Unknown ESPN proxy error',
      }),
      {
        status: 502,
        headers: { 'content-type': 'application/json' },
      },
    );
  }
};
