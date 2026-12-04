using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace JxFinance.Infrastructure.Data.Migrations;

/// <inheritdoc />
public partial class _20261204162712_RemoveInstallationTimeZone : Migration
{
    /// <inheritdoc />
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.DropColumn(
            name: "TimeZone",
            table: "InstanceSettings");
    }

    /// <inheritdoc />
    protected override void Down(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.AddColumn<string>(
            name: "TimeZone",
            table: "InstanceSettings",
            type: "character varying(64)",
            maxLength: 64,
            nullable: false,
            defaultValue: "");
    }
}
