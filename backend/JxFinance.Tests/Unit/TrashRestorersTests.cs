using JxFinance.Domain.Settings;
using JxFinance.Domain.Trash;
using JxFinance.Endpoints.Trash.Services;

namespace JxFinance.Tests.Unit;

public sealed class TrashRestorersTests
{
    [Fact]
    public void Every_trash_kind_has_a_restorer()
    {
        var missing = Enum.GetValues<TrashKind>().Where(kind => TrashRestorers.Of(kind) is null).ToList();

        Assert.Empty(missing);
    }

    [Theory]
    [InlineData(TrashKind.Transaction, null)]
    [InlineData(TrashKind.Transfer, null)]
    [InlineData(TrashKind.Conversion, null)]
    [InlineData(TrashKind.Budget, null)]
    [InlineData(TrashKind.Goal, null)]
    [InlineData(TrashKind.Asset, null)]
    [InlineData(TrashKind.Debt, null)]
    [InlineData(TrashKind.RecurringBill, null)]
    [InlineData(TrashKind.InvestmentTransaction, Feature.Investments)]
    [InlineData(TrashKind.Category, null)]
    [InlineData(TrashKind.Tag, null)]
    [InlineData(TrashKind.CategorizationRule, null)]
    [InlineData(TrashKind.Household, null)]
    [InlineData(TrashKind.Attachment, null)]
    [InlineData(TrashKind.CsvImportMapping, null)]
    [InlineData(TrashKind.SharedExpense, null)]
    [InlineData(TrashKind.Settlement, null)]
    [InlineData(TrashKind.TransactionGroup, null)]
    [InlineData(TrashKind.Contact, null)]
    [InlineData(TrashKind.ContactSplit, null)]
    [InlineData(TrashKind.ContactPayment, null)]
    public void Each_kind_belongs_to_its_feature(TrashKind kind, Feature? feature) =>
        Assert.Equal(feature, TrashRestorers.FeatureOf(kind));

    [Theory]
    [InlineData(TrashKind.Category)]
    [InlineData(TrashKind.Tag)]
    [InlineData(TrashKind.CategorizationRule)]
    [InlineData(TrashKind.Household)]
    [InlineData(TrashKind.TransactionGroup)]
    public void Kinds_that_record_changes_load_them(TrashKind kind) =>
        Assert.True(TrashRestorers.Of(kind)!.UsesChanges);
}
