using System.Security.Cryptography;

namespace JxFinance.Infrastructure.Attachments;

public static class HashingCopy
{
    public const int BufferBytes = 81920;

    public static async Task<StoredAttachment> CopyAsync(
        Stream content,
        Stream output,
        string path,
        long maximumBytes,
        CancellationToken cancellationToken)
    {
        using var hash = IncrementalHash.CreateHash(HashAlgorithmName.SHA256);
        var buffer = new byte[BufferBytes];
        long total = 0;
        int read;
        while ((read = await content.ReadAsync(buffer, cancellationToken)) > 0)
        {
            total += read;
            if (total > maximumBytes)
            {
                throw new AttachmentTooLargeException(maximumBytes);
            }

            hash.AppendData(buffer, 0, read);
            await output.WriteAsync(buffer.AsMemory(0, read), cancellationToken);
        }

        return new StoredAttachment(path, total, Convert.ToHexStringLower(hash.GetHashAndReset()));
    }
}
