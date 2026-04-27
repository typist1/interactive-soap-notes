import { NextApiRequest, NextApiResponse } from 'next';

type Data = {
  msg: string;
  success: boolean;
  data?: any;
  error?: any;
};

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse<Data>
) {
  if (!process.env.STUDIO_API) {
    return res.status(500).json({ msg: 'STUDIO_API not configured', success: false });
  }

  switch (req.method) {
    case 'GET': {
      try {
        const response = await fetch(`${process.env.STUDIO_API}/venues/sig`);
        if (!response.ok) throw new Error(`studio-api returned ${response.status}`);
        const data = await response.json();
        return res.status(200).json({ msg: 'Fetched SIG schedule', success: true, data });
      } catch (error) {
        return res.status(400).json({ msg: 'Could not fetch SIG schedule', success: false, error });
      }
    }

    case 'PUT': {
      try {
        const { id } = req.query;
        const response = await fetch(`${process.env.STUDIO_API}/venues/sig/${id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(req.body)
        });
        if (!response.ok) {
          const text = await response.text();
          throw new Error(text);
        }
        const data = await response.json();
        return res.status(200).json({ msg: 'SIG schedule updated', success: true, data });
      } catch (error) {
        return res.status(400).json({ msg: 'Could not update SIG schedule', success: false, error });
      }
    }

    default:
      return res.status(400).json({ msg: 'Route not found', success: false });
  }
}
