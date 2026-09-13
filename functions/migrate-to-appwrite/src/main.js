export default async ({ req, res, log, error }) => {
  return res.json({
    ok: true,
    message: 'Appwrite collections are active and initialized.',
  });
};
