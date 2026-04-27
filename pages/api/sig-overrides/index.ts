import { NextApiRequest, NextApiResponse } from 'next';
import dbConnect from '../../../lib/dbConnect';
import SigWeeklyOverrideModel from '../../../models/SigWeeklyOverrideModel';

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
  await dbConnect();

  switch (req.method) {
    case 'GET': {
      try {
        const { weekStart } = req.query;
        const filter = weekStart ? { weekStart: new Date(weekStart as string) } : {};
        const overrides = await SigWeeklyOverrideModel.find(filter).sort({ sigName: 1 });
        return res.status(200).json({ msg: 'Fetched overrides', success: true, data: overrides });
      } catch (error) {
        return res.status(400).json({ msg: 'Could not fetch overrides', success: false, error });
      }
    }

    case 'POST': {
      try {
        const { sigMeetingId, sigName, weekStart, newDate, newStartTime, newEndTime } = req.body;
        const override = await SigWeeklyOverrideModel.create({
          sigMeetingId,
          sigName,
          weekStart: new Date(weekStart),
          newDate: new Date(newDate),
          newStartTime,
          newEndTime
        });
        return res.status(200).json({ msg: 'Override created', success: true, data: override });
      } catch (error) {
        return res.status(400).json({ msg: 'Could not create override', success: false, error });
      }
    }

    case 'PUT': {
      try {
        const { id } = req.query;
        const { newDate, newStartTime, newEndTime, weekStart } = req.body;
        const update: any = {};
        if (newDate !== undefined) update.newDate = new Date(newDate);
        if (newStartTime !== undefined) update.newStartTime = newStartTime;
        if (newEndTime !== undefined) update.newEndTime = newEndTime;
        if (weekStart !== undefined) update.weekStart = new Date(weekStart);
        const updated = await SigWeeklyOverrideModel.findByIdAndUpdate(
          id,
          { $set: update },
          { new: true }
        );
        if (!updated) return res.status(404).json({ msg: 'Override not found', success: false });
        return res.status(200).json({ msg: 'Override updated', success: true, data: updated });
      } catch (error) {
        return res.status(400).json({ msg: 'Could not update override', success: false, error });
      }
    }

    case 'DELETE': {
      try {
        const { id } = req.query;
        await SigWeeklyOverrideModel.findByIdAndDelete(id);
        return res.status(200).json({ msg: 'Override deleted', success: true });
      } catch (error) {
        return res.status(400).json({ msg: 'Could not delete override', success: false, error });
      }
    }

    default:
      return res.status(400).json({ msg: 'Route not found', success: false });
  }
}
