using JxFinance.Common.Settings;
using JxFinance.Domain.Settings;

namespace JxFinance.Tests.Support;

public sealed class FixedSettings(InstanceSettings settings) : IInstanceSettingsStore
{
    public InstanceSettingsSnapshot Current { get; private set; } = InstanceSettingsSnapshot.From(settings);

    public InstanceSettings Defaults() => settings;

    public void Set(InstanceSettings value) => Current = InstanceSettingsSnapshot.From(value);
}
