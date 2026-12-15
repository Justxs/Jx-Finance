using System.Security.Cryptography;

namespace JxFinance.Infrastructure.Attachments;

public sealed class AttachmentStaging(AttachmentStore store, string directory) : IDisposable
{
    private readonly Dictionary<Guid, StoredAttachment> staged = [];

    public async Task<StoredAttachment> AddAsync(Guid id, Stream content, long maximumBytes, CancellationToken cancellationToken)
    {
        var path = Path.Combine(directory, id.ToString("N"));
        StoredAttachment stored;
        await using (var output = new FileStream(path, FileMode.Create, FileAccess.Write, FileShare.None, HashingCopy.BufferBytes, useAsync: true))
        {
            stored = await HashingCopy.CopyAsync(content, output, path, maximumBytes, cancellationToken);
        }

        staged.Add(id, stored);
        return stored;
    }

    public async Task<int> PublishAsync(CancellationToken cancellationToken)
    {
        foreach (var (id, file) in staged)
        {
            cancellationToken.ThrowIfCancellationRequested();
            await using var existing = store.TryOpenRead(id);
            if (existing is null)
            {
                File.Move(file.Path, store.PathOf(id));
                continue;
            }

            var hash = await SHA256.HashDataAsync(existing, cancellationToken);
            if (Convert.ToHexStringLower(hash) != file.Sha256)
            {
                throw new IOException("An attachment with different contents already exists.");
            }
        }

        return staged.Count;
    }

    public void Dispose()
    {
        if (Directory.Exists(directory))
        {
            Directory.Delete(directory, recursive: true);
        }
    }
}
