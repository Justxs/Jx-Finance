using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace JxFinance.Infrastructure.Data.Migrations
{
    /// <inheritdoc />
    public partial class RemoveMostFeatureSwitches : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "Features_Attachments",
                table: "InstanceSettings");

            migrationBuilder.DropColumn(
                name: "Features_Budgets",
                table: "InstanceSettings");

            migrationBuilder.DropColumn(
                name: "Features_CashFlowForecast",
                table: "InstanceSettings");

            migrationBuilder.DropColumn(
                name: "Features_CategorizationRules",
                table: "InstanceSettings");

            migrationBuilder.DropColumn(
                name: "Features_Goals",
                table: "InstanceSettings");

            migrationBuilder.DropColumn(
                name: "Features_Households",
                table: "InstanceSettings");

            migrationBuilder.DropColumn(
                name: "Features_Import",
                table: "InstanceSettings");

            migrationBuilder.DropColumn(
                name: "Features_MonthClose",
                table: "InstanceSettings");

            migrationBuilder.DropColumn(
                name: "Features_MultiCurrency",
                table: "InstanceSettings");

            migrationBuilder.DropColumn(
                name: "Features_NetWorth",
                table: "InstanceSettings");

            migrationBuilder.DropColumn(
                name: "Features_PayeeNames",
                table: "InstanceSettings");

            migrationBuilder.DropColumn(
                name: "Features_People",
                table: "InstanceSettings");

            migrationBuilder.DropColumn(
                name: "Features_RecurringBills",
                table: "InstanceSettings");

            migrationBuilder.DropColumn(
                name: "Features_Reports",
                table: "InstanceSettings");

            migrationBuilder.DropColumn(
                name: "Features_UnusualAmounts",
                table: "InstanceSettings");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<bool>(
                name: "Features_Attachments",
                table: "InstanceSettings",
                type: "boolean",
                nullable: false,
                defaultValue: true);

            migrationBuilder.AddColumn<bool>(
                name: "Features_Budgets",
                table: "InstanceSettings",
                type: "boolean",
                nullable: false,
                defaultValue: false);

            migrationBuilder.AddColumn<bool>(
                name: "Features_CashFlowForecast",
                table: "InstanceSettings",
                type: "boolean",
                nullable: false,
                defaultValue: true);

            migrationBuilder.AddColumn<bool>(
                name: "Features_CategorizationRules",
                table: "InstanceSettings",
                type: "boolean",
                nullable: false,
                defaultValue: true);

            migrationBuilder.AddColumn<bool>(
                name: "Features_Goals",
                table: "InstanceSettings",
                type: "boolean",
                nullable: false,
                defaultValue: false);

            migrationBuilder.AddColumn<bool>(
                name: "Features_Households",
                table: "InstanceSettings",
                type: "boolean",
                nullable: false,
                defaultValue: false);

            migrationBuilder.AddColumn<bool>(
                name: "Features_Import",
                table: "InstanceSettings",
                type: "boolean",
                nullable: false,
                defaultValue: false);

            migrationBuilder.AddColumn<bool>(
                name: "Features_MonthClose",
                table: "InstanceSettings",
                type: "boolean",
                nullable: false,
                defaultValue: true);

            migrationBuilder.AddColumn<bool>(
                name: "Features_MultiCurrency",
                table: "InstanceSettings",
                type: "boolean",
                nullable: false,
                defaultValue: false);

            migrationBuilder.AddColumn<bool>(
                name: "Features_NetWorth",
                table: "InstanceSettings",
                type: "boolean",
                nullable: false,
                defaultValue: false);

            migrationBuilder.AddColumn<bool>(
                name: "Features_PayeeNames",
                table: "InstanceSettings",
                type: "boolean",
                nullable: false,
                defaultValue: true);

            migrationBuilder.AddColumn<bool>(
                name: "Features_People",
                table: "InstanceSettings",
                type: "boolean",
                nullable: false,
                defaultValue: true);

            migrationBuilder.AddColumn<bool>(
                name: "Features_RecurringBills",
                table: "InstanceSettings",
                type: "boolean",
                nullable: false,
                defaultValue: false);

            migrationBuilder.AddColumn<bool>(
                name: "Features_Reports",
                table: "InstanceSettings",
                type: "boolean",
                nullable: false,
                defaultValue: false);

            migrationBuilder.AddColumn<bool>(
                name: "Features_UnusualAmounts",
                table: "InstanceSettings",
                type: "boolean",
                nullable: false,
                defaultValue: true);
        }
    }
}
