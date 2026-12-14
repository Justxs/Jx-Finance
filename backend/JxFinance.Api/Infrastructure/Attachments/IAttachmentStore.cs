namespace JxFinance.Infrastructure.Attachments;

public interface IAttachmentStore
{
    Task<StoredAttachment> WriteTemporaryAsync(Stream content, long maximumBytes, CancellationToken cancellationToken);

    Task<byte[]> ReadAsync(StoredAttachment temporary, CancellationToken cancellationToken);

    Task<StoredAttachment> ReplaceAsync(StoredAttachment temporary, byte[] content, CancellationToken cancellationToken);

    void Keep(StoredAttachment temporary, Guid id);

    void Discard(StoredAttachment temporary);

    bool Exists(Guid id);

    Stream? TryOpenRead(Guid id);

    void Delete(Guid id);

    AttachmentStaging BeginStaging();

    int RemoveOrphans(IReadOnlySet<Guid> known);
}
