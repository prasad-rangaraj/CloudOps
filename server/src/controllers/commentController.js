import * as commentService from '../services/commentService.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const createComment = asyncHandler(async (req, res) => {
  const comment = await commentService.addComment({
    incident: req.incident,
    workspace: req.workspace,
    membership: req.membership,
    user: req.user,
    content: req.body.content,
    mentions: req.body.mentions,
  });

  return sendSuccess(res, {
    statusCode: 201,
    message: 'Comment added successfully',
    data: { comment },
  });
});

export const listComments = asyncHandler(async (req, res) => {
  const comments = await commentService.listIncidentComments(req.incident._id);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Comments retrieved',
    data: { comments },
  });
});
